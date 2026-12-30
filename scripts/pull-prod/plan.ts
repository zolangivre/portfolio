import { isLocalDatabase } from '../../src/lib/storage'

/**
 * Left empty in the copy: what visitors wrote, what opens a session or an API
 * access, and rows that only make sense where they were made. The structure
 * still comes along. The tables pointing at these are in the list too, or their
 * foreign keys would break.
 */
export const EMPTY_TABLES = [
  'messages',
  'users_sessions',
  'payload_mcp_api_keys',
  'payload_jobs*',
  'payload_locked_documents*',
  'payload_preferences*',
  'exports*',
  'imports*',
]

type PullEnv = { DATABASE_URL?: string; PROD_DATABASE_URL?: string }

/**
 * Where to read and where to write, or an error. The only thing between a
 * mixed-up variable and the live content, so it refuses rather than guesses:
 * the target has to be on this machine, and the source must not be.
 */
export function planPull({ DATABASE_URL, PROD_DATABASE_URL }: PullEnv) {
  if (!PROD_DATABASE_URL || !URL.canParse(PROD_DATABASE_URL)) {
    throw new Error(
      'PROD_DATABASE_URL manque dans .env. Copiez l’adresse de la branche « main » depuis console.neon.tech (bouton Connect).',
    )
  }

  if (!DATABASE_URL || !isLocalDatabase(DATABASE_URL)) {
    throw new Error('DATABASE_URL doit être la base locale : la copie remplace son contenu.')
  }

  if (isLocalDatabase(PROD_DATABASE_URL)) {
    throw new Error('PROD_DATABASE_URL désigne une base locale, pas la production.')
  }

  const source = new URL(PROD_DATABASE_URL)
  // pg_dump needs a session of its own, which Neon's pooler doesn't give.
  source.hostname = source.hostname.replace('-pooler.', '.')

  const target = decodeURIComponent(new URL(DATABASE_URL).pathname.slice(1))

  // It ends up in SQL and in file names.
  if (!/^[\w-]+$/.test(target)) {
    throw new Error(`Nom de base locale inattendu : « ${target} ».`)
  }

  return { source: source.href, target }
}
