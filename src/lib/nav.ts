import type { Navigation, SectionsVisibility } from '@/payload-types'

import { resolveHomeOrder } from './homeOrder'
import type { Locale } from './locale'

/**
 * Resolves a CMS-authored nav/footer href into a route-safe href.
 *
 * Section anchors (e.g. "#contact") only exist on the homepage. A plain
 * `<a href="#contact">` just appends the hash to whatever route is
 * currently active (e.g. `/fr/journal#contact`), which never scrolls
 * anywhere useful. Prefixing the hash with the current locale's homepage
 * path makes it work from any route: Next.js's <Link> navigates to the
 * homepage first (if not already there) and then scrolls to the target
 * element once it exists in the DOM.
 *
 * Absolute paths and external URLs are left untouched.
 */
export function resolveNavHref(locale: Locale, href: string): string {
  if (href.startsWith('#')) {
    return `/${locale}${href}`
  }

  return href
}

/**
 * Keys of `sections-visibility` that a nav href can map to. Kept in sync
 * with the section ids rendered on the homepage.
 */
export const SECTION_KEYS = [
  'hero',
  'about',
  'projects',
  'experience',
  'education',
  'skills',
  'testimonials',
  'contact',
  'journal',
] as const

export type SectionKey = (typeof SECTION_KEYS)[number]

/**
 * Maps a CMS-authored href (e.g. "#projects") to a known section key, or
 * `null` if it doesn't match one (external links, arbitrary paths). Hrefs
 * that don't map to a known section are always shown — visibility only
 * hides links we can confidently tie to a toggle.
 */
export function extractSectionKey(href: string): SectionKey | null {
  if (!href.startsWith('#')) {
    return null
  }

  const key = href.slice(1).toLowerCase()

  return (SECTION_KEYS as readonly string[]).includes(key) ? (key as SectionKey) : null
}

/** The sections the homepage only previews, and the page that has everything. */
const SECTION_PAGES: Partial<Record<SectionKey, string>> = {
  journal: '/journal',
  projects: '/projects',
}

/** The page of the section a nav link points at, or `null` if it has none. */
export function sectionPageHref(locale: Locale, href: string): string | null {
  const key = extractSectionKey(href)
  const page = key ? SECTION_PAGES[key] : undefined

  return page ? `/${locale}${page}` : null
}

export type NavItem = Pick<NonNullable<Navigation['items']>[number], 'href' | 'id' | 'label'>

type NavItemsOptions = {
  hasJournalEntries: boolean
  items: NavItem[] | null | undefined
  journalLabel: string
  locale: Locale
  sections: SectionsVisibility | null
}

/**
 * The links of the header, in the order of the CMS, minus the sections turned
 * off, plus the journal. That one isn't in the CMS list; it goes before the
 * first link whose section comes after it on the homepage. Without a published
 * entry the homepage has no such section: the link then goes straight to the
 * journal page.
 */
export function navItems({
  hasJournalEntries,
  items,
  journalLabel,
  locale,
  sections,
}: NavItemsOptions): NavItem[] {
  const visible = (items ?? []).filter(({ href }) => {
    const key = extractSectionKey(href)

    return key === null || sections?.[key] !== false
  })

  if (
    sections?.journal === false ||
    visible.some(({ href }) => extractSectionKey(href) === 'journal')
  ) {
    return visible
  }

  const order = resolveHomeOrder(sections?.homeOrder)
  const after = order.slice(order.indexOf('journal') + 1) as SectionKey[]
  const next = visible.findIndex(({ href }) => {
    const key = extractSectionKey(href)

    return key !== null && after.includes(key)
  })
  const at = next === -1 ? visible.length : next
  const journal = {
    href: hasJournalEntries ? '#journal' : `/${locale}/journal`,
    label: journalLabel,
  }

  return [...visible.slice(0, at), journal, ...visible.slice(at)]
}

/**
 * The header's links in the order of the homepage, for the section rail: its
 * dots stand for the sections as they scroll by. Links that point at no
 * section go last.
 */
export function railItems(items: NavItem[], sections: SectionsVisibility | null): NavItem[] {
  const page: SectionKey[] = ['hero', ...resolveHomeOrder(sections?.homeOrder)]
  const position = ({ href }: NavItem) => {
    const key = extractSectionKey(href)

    return key ? page.indexOf(key) : page.length
  }

  return [...items].sort((a, b) => position(a) - position(b))
}
