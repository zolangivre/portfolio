/** The hosts of a database on this machine; `postgres` is its name in docker-compose. */
const LOCAL_DATABASE_HOSTS = new Set(['localhost', '127.0.0.1', '[::1]', 'postgres'])

export function isLocalDatabase(url: string | undefined): boolean {
  return Boolean(url && URL.canParse(url) && LOCAL_DATABASE_HOSTS.has(new URL(url).hostname))
}

/**
 * Whether uploads go to the R2 bucket. Never with a local database, whatever
 * keys `.env` holds: there is one bucket, production's, and a local copy of the
 * content (`pnpm pull:prod`) names the very same files. Deleting an image in
 * the local admin would delete it from the live site.
 *
 * Two cases only need the fields the storage plugin adds, and save no file:
 * `generate:types`, which would drop them from payload-types.ts, and the tests,
 * which set placeholder keys (schemaDrift.int.spec.ts).
 */
export function usesBucket(
  env: Partial<NodeJS.ProcessEnv> = process.env,
  argv: string[] = process.argv,
): boolean {
  if (!env.R2_ACCESS_KEY_ID) return false

  return (
    env.NODE_ENV === 'test' || argv.includes('generate:types') || !isLocalDatabase(env.DATABASE_URL)
  )
}
