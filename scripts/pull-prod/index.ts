/**
 * Copies the content of production into the local database: `pnpm pull:prod`.
 *
 * One way only. Production is read by pg_dump, in a read-only transaction, and
 * nothing here ever writes to it. The local database is replaced, once the copy
 * is complete; the previous one is kept aside as `<name>-before-pull`.
 *
 * The images and videos are downloaded into the local upload folders. With a
 * local database the app never touches the bucket (src/lib/storage.ts), so
 * deleting one here deletes the local copy only.
 *
 * Needs PROD_DATABASE_URL in `.env`, and the Postgres of docker-compose, whose
 * own pg_dump is used: same major version as Neon, nothing to install.
 */
import 'dotenv/config'
import { execFileSync } from 'node:child_process'
import { rmSync } from 'node:fs'

import { FILES_QUERY, pullFiles } from './files'
import { EMPTY_TABLES, planPull } from './plan'

const fail = (message: string): never => {
  console.error(`\n✘ ${message}\n`)
  process.exit(1)
}

let plan: ReturnType<typeof planPull>

try {
  plan = planPull(process.env)
} catch (error) {
  fail((error as Error).message)
}

const { source, target } = plan!
const incoming = `${target}-incoming`
const previous = `${target}-before-pull`
const dump = `/tmp/${incoming}.dump`

let container = ''

try {
  container = execFileSync('docker', ['compose', 'ps', '-q', 'postgres'], {
    encoding: 'utf8',
  }).trim()
} catch {
  // Docker itself isn't running: same message as below.
}

if (!container) fail('Postgres ne tourne pas. Lancez : docker compose up -d postgres')

/** Runs in the Postgres container. The address travels in the environment, out of any command line or error message. */
const inPostgres = (command: string[], input?: string) =>
  execFileSync('docker', ['exec', '-i', '-e', 'SOURCE_URL', container, ...command], {
    encoding: 'utf8',
    env: { ...process.env, SOURCE_URL: source },
    input,
    stdio: ['pipe', 'pipe', 'inherit'],
  })

const sql = (database: string, statement: string) =>
  inPostgres(
    ['psql', '-U', 'postgres', '-d', database, '-v', 'ON_ERROR_STOP=1', '-qAt'],
    `set client_min_messages = warning;\n${statement}`,
  ).trim()

const exists = (database: string) =>
  sql('postgres', `select 1 from pg_database where datname = '${database}'`) === '1'

const IN_USE = 'La base locale est utilisée. Arrêtez le serveur (pnpm dev), puis relancez.'

const isInUse = () =>
  sql('postgres', `select count(*) from pg_stat_activity where datname = '${target}'`) !== '0'

if (isInUse()) fail(IN_USE)

let failure = ''

try {
  console.log('1/5 Lecture de la production…')
  inPostgres([
    'sh',
    '-c',
    `pg_dump "$SOURCE_URL" -Fc --no-owner --no-acl -n public ${EMPTY_TABLES.map(
      (table) => `--exclude-table-data='public.${table}'`,
    ).join(' ')} -f ${dump}`,
  ])

  console.log('2/5 Copie en local…')
  sql('postgres', `drop database if exists "${incoming}"`)
  sql('postgres', `create database "${incoming}"`)
  // -n public: the schema itself is already there.
  inPostgres(
    ['pg_restore', '-U', 'postgres', '-d', incoming, '-n', 'public']
      .concat(['--no-owner', '--no-acl', '--exit-on-error'])
      .concat(dump),
  )

  if (isInUse()) throw new Error(IN_USE)

  console.log('3/5 Remplacement de la base locale…')
  if (exists(target)) {
    sql('postgres', `drop database if exists "${previous}"`)
    sql('postgres', `alter database "${target}" rename to "${previous}"`)
  }
  sql('postgres', `alter database "${incoming}" rename to "${target}"`)
} catch (error) {
  // The tools have already printed their own message.
  failure =
    (error as Error).message === IN_USE
      ? IN_USE
      : 'La copie a échoué. La production n’a pas été touchée.'
}

// Production's content isn't left lying around, whatever happened.
inPostgres(['rm', '-f', dump])
sql('postgres', `drop database if exists "${incoming}"`)

if (failure) fail(failure)

console.log('4/5 Migrations de la branche en cours…')
execFileSync('pnpm', ['payload', 'migrate'], { stdio: 'inherit' })

// Next's data cache still holds the content of the previous database.
for (const cache of ['.next/dev/cache/fetch-cache', '.next/cache/fetch-cache']) {
  rmSync(cache, { force: true, recursive: true })
}

const publicUrl = process.env.R2_PUBLIC_URL

if (publicUrl) {
  console.log('5/5 Images et vidéos (long la première fois)…')
  const files = JSON.parse(sql(target, FILES_QUERY))
  const { downloaded, missing } = await pullFiles(files, publicUrl, process.env.UPLOADS_DIR || '')

  console.log(
    `    ${downloaded} téléchargés, ${files.length - downloaded - missing.length} déjà là.`,
  )
  if (missing.length) console.warn(`    Introuvables :\n    - ${missing.join('\n    - ')}`)
} else {
  console.warn('5/5 R2_PUBLIC_URL manque dans .env : les images ne s’afficheront pas.')
}

console.log(`
✔ La base locale contient les données de production.
  Lancez « pnpm dev ». Connectez-vous à l’admin avec votre compte de production.
  Rien de ce que vous modifiez ici ne part en production.
  L’ancienne base locale est gardée sous le nom « ${previous} ».
`)
