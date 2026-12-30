/**
 * The homepage's sections in their default order, which is also the order an
 * editor starts from in the admin. The hero isn't one of them: it carries the
 * h1 and the LCP image, so it always comes first.
 */
export const DEFAULT_HOME_ORDER = [
  'projects',
  'experience',
  'education',
  'skills',
  'about',
  'journal',
  'testimonials',
  'contact',
] as const

export type HomeSectionKey = (typeof DEFAULT_HOME_ORDER)[number]

const isHomeSectionKey = (value: string): value is HomeSectionKey =>
  (DEFAULT_HOME_ORDER as readonly string[]).includes(value)

/**
 * Every section exactly once, in the order chosen in the admin. What the
 * list leaves out goes last, in the default order: hiding a section is the
 * visibility toggles' job.
 */
export function resolveHomeOrder(value: readonly string[] | null | undefined): HomeSectionKey[] {
  return [...new Set([...(value ?? []).filter(isHomeSectionKey), ...DEFAULT_HOME_ORDER])]
}
