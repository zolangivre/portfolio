import { APIError, type CollectionBeforeOperationHook, type Where } from 'payload'

/**
 * Bounds what one anonymous REST read may ask of the database.
 *
 * The REST API is public, and Payload caps neither a query's `where` nor its
 * page size. Each condition on a relationship (`category.slug`) adds joins —
 * two per condition with the access rule's own — so a single request listing
 * thousands of them sent Neon one statement with thousands of joins. `sort`
 * does the same: each path through a relationship adds its joins, kept even
 * when the field at the end doesn't exist. And `?limit=1000000` or
 * `?pagination=false` asked for every row at once.
 *
 * Only anonymous REST requests are bounded: the site's pages read through
 * the Local API, and editors and MCP keys are signed in.
 */

/** A visitor never needs more rows than the site shows in one list. */
export const MAX_ANONYMOUS_LIMIT = 100

/** Far above anything a filter on this site needs. */
export const MAX_ANONYMOUS_CONDITIONS = 20

/** The site's own lists sort by one field, two at most. */
export const MAX_ANONYMOUS_SORTS = 5

/**
 * How many fields a path may go through (`technologies.category.slug` is 3).
 * Each relationship on the way adds joins, and a folder has a parent folder:
 * without this, one path could be as long as the request.
 */
export const MAX_ANONYMOUS_PATH_DEPTH = 4

type QueryArgs = { limit?: number; pagination?: boolean; sort?: unknown; where?: Where }

const isPlainObject = (value: unknown): value is Record<string, unknown> =>
  typeof value === 'object' && value !== null && !Array.isArray(value)

/** Payload reads `__` in a path as a dot. */
const isTooDeep = (path: string) => path.split(/\.|__/).length > MAX_ANONYMOUS_PATH_DEPTH

/**
 * What an operator adds: one condition, plus those of its value when that is a
 * filter of its own (`technologies: { contains: { or: […] } }`).
 */
const countOperand = (operand: unknown): number =>
  1 + (isPlainObject(operand) ? countConditions(operand) : 0)

/**
 * The conditions in a `where`, through every `and` / `or`, counted the way
 * Payload reads them: it matches `and` / `or` in any case (`OR`, `And`), and
 * each operator under a field (`{ equals, in, like }`) is a condition of its
 * own, plus the conditions of a nested filter. A shape Payload wouldn't
 * read as a plain list of conditions counts as over the limit rather than as
 * one, and so does a path that goes too deep.
 */
export function countConditions(where: unknown): number {
  if (where === undefined) return 0
  if (!isPlainObject(where)) return Infinity

  let count = 0

  for (const [key, value] of Object.entries(where)) {
    const lower = key.toLowerCase()

    if (lower === 'and' || lower === 'or') {
      if (!Array.isArray(value)) return Infinity
      for (const nested of value) count += countConditions(nested)
    } else if (isTooDeep(key)) {
      return Infinity
    } else if (isPlainObject(value)) {
      const operands = Object.values(value)
      count += operands.reduce<number>((sum, operand) => sum + countOperand(operand), 0) || 1
    } else {
      count += 1
    }

    if (count > MAX_ANONYMOUS_CONDITIONS) return count
  }

  return count
}

/**
 * The fields a `sort` lists. Payload hands the hook a list, already split on
 * commas; an entry is split again here, so one that still holds commas can't
 * pass for a single field. A path that goes too deep counts as over the limit.
 */
export function countSorts(sort: unknown): number {
  if (sort === undefined || sort === null) return 0

  const paths = (Array.isArray(sort) ? sort : [sort]).flatMap((entry) => String(entry).split(','))

  return paths.some(isTooDeep) ? Infinity : paths.length
}

export const limitAnonymousQueries: CollectionBeforeOperationHook = ({ args, operation, req }) => {
  if (req.payloadAPI !== 'REST' || req.user) return args
  if (operation !== 'read' && operation !== 'count') return args

  const query = args as QueryArgs

  if (countConditions(query.where) > MAX_ANONYMOUS_CONDITIONS) {
    throw new APIError(
      `Une requête anonyme accepte au plus ${MAX_ANONYMOUS_CONDITIONS} conditions, sur des chemins de ${MAX_ANONYMOUS_PATH_DEPTH} champs au plus.`,
      400,
    )
  }

  if (countSorts(query.sort) > MAX_ANONYMOUS_SORTS) {
    throw new APIError(
      `Une requête anonyme trie sur au plus ${MAX_ANONYMOUS_SORTS} champs, par des chemins de ${MAX_ANONYMOUS_PATH_DEPTH} champs au plus.`,
      400,
    )
  }

  // `count` has no page, and a read by id has no limit to cap.
  if (operation === 'count' || query.limit === undefined) {
    return query.pagination === false ? ({ ...args, pagination: true } as typeof args) : args
  }

  const limit = query.limit > 0 ? Math.min(query.limit, MAX_ANONYMOUS_LIMIT) : MAX_ANONYMOUS_LIMIT

  return { ...args, limit, pagination: true } as typeof args
}
