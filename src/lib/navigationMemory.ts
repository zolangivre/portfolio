/**
 * What the browser tab remembers of the visit, so that going back leads to
 * where the visitor was: which page they came from, how far down each page
 * was, and which category each list was filtered on.
 *
 * Module state, only ever written from the browser (event handlers and
 * effects). On the server, and after a full load, it is empty: every reader
 * then gets the default, which is also what the served HTML shows.
 */

/** Where the back link of a project or journal entry leads. */
export type Origin = 'home' | 'list'

type Return = {
  /** The id of the card to have on screen, if the page still has it. */
  cardId?: string
  path: string
}

export type Arrival = {
  cardId?: string
  /** `history` for the browser's back and forward, `return` for a back link. */
  kind: 'history' | 'link' | 'return'
  /** Where the page was left; `undefined` if it wasn't seen, or on a `link`. */
  position?: number
}

let currentPath: string | null = null
let historyTarget: string | null = null
let pendingReturn: Return | null = null

const filters = new Map<string, number | null>()
const origins = new Map<string, Origin>()
const positions = new Map<string, number>()

const isHome = (path: string) => /^\/[^/]+\/?$/.test(path)
const parentOf = (path: string) => path.slice(0, path.lastIndexOf('/'))

/** Where a page opened from the one on screen was opened from. */
function originFrom(from: string | null, to: string): Origin {
  if (from === null) {
    return 'list'
  }

  if (isHome(from)) {
    return 'home'
  }

  // Previous / next: still the same visit to the series.
  return parentOf(from) === parentOf(to) ? (origins.get(from) ?? 'list') : 'list'
}

/**
 * The origin of the page at `path`. Read while that page renders, so before
 * `arrive` has run for it: the page it replaces is still the current one.
 */
export function originOf(path: string): Origin {
  return path === currentPath || path === historyTarget
    ? (origins.get(path) ?? 'list')
    : originFrom(currentPath, path)
}

/** The page a full load opened. */
export function startAt(path: string) {
  currentPath = path
}

/**
 * The browser is going back or forward to `path`. A move between two sections
 * of the page on screen isn't a page change: nothing would come to use it up,
 * and the next link followed would pass for one.
 */
export function noteHistoryMove(path: string) {
  historyTarget = path === currentPath ? null : path
}

/** A back link to `path` was followed. */
export function requestReturn(path: string, cardId?: string) {
  pendingReturn = { cardId, path }
}

/** Whether the page being rendered is one the visitor is coming back to. */
export function isReturning(): boolean {
  return historyTarget !== null || pendingReturn !== null
}

export function savePosition(y: number) {
  if (currentPath !== null) {
    positions.set(currentPath, y)
  }
}

export function saveFilter(path: string, categoryId: number | null) {
  filters.set(path, categoryId)
}

/** The filter a list was left on, for a visitor coming back to it only. */
export function returningFilter(path: string): number | null {
  return isReturning() ? (filters.get(path) ?? null) : null
}

/** The page at `path` is now the one on screen. Says how the visitor got there. */
export function arrive(path: string): Arrival {
  const origin = originOf(path)
  const viaHistory = historyTarget === path
  const via = pendingReturn?.path === path ? pendingReturn : null

  origins.set(path, origin)
  currentPath = path
  historyTarget = null
  pendingReturn = null

  if (viaHistory) {
    return { kind: 'history', position: positions.get(path) }
  }

  return via
    ? { cardId: via.cardId, kind: 'return', position: positions.get(path) }
    : { kind: 'link' }
}
