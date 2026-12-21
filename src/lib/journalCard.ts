import type { Category, Journal } from '@/payload-types'

import type { Dictionary } from './i18n/dictionary'
import type { Locale } from './locale'
import { getImageSrc } from './media'
import { compareOrderKeys } from './order'
import { readingTimeLabel } from './richText'

/** A journal category as the filters and the cards need it. */
export type JournalCardCategory = { id: number; name: string }

/**
 * What a journal card shows, and nothing else. The grid filters in the
 * browser, so whatever it's given is sent along with the page: handing it the
 * entries themselves put every full text and gallery in the HTML.
 */
export type JournalCardModel = {
  category: JournalCardCategory | null
  cover: { alt: string; placeholder: string | null; src: string } | null
  /** Already formatted for the locale. */
  date: string
  featured: boolean
  id: number
  location: string | null
  /** Null when it isn't worth showing (see readingTimeLabel). */
  readingTime: string | null
  shortDescription: string
  slug: string
  tags: string[]
  title: string
}

const MAX_TAGS = 4

// Pinned to UTC: the date is a stored calendar day, and formatting it in the
// server's own time zone can land on the day before or after.
const dateFormatters: Record<Locale, Intl.DateTimeFormat> = {
  fr: new Intl.DateTimeFormat('fr', {
    day: 'numeric',
    month: 'long',
    timeZone: 'UTC',
    year: 'numeric',
  }),
  en: new Intl.DateTimeFormat('en', {
    day: 'numeric',
    month: 'long',
    timeZone: 'UTC',
    year: 'numeric',
  }),
}

/** The entry's category, or null if the query didn't resolve it. */
function resolveCategory(entry: Journal): Category | null {
  return typeof entry.category === 'object' && entry.category ? entry.category : null
}

function toCover(media: Journal['coverImage']): JournalCardModel['cover'] {
  const src = getImageSrc(media)

  return src && media && typeof media === 'object'
    ? { alt: media.alt, placeholder: media.placeholder ?? null, src }
    : null
}

export function toJournalCard(
  entry: Journal,
  locale: Locale,
  dictionary: Dictionary,
): JournalCardModel {
  const category = resolveCategory(entry)

  return {
    category: category ? { id: category.id, name: category.name } : null,
    cover: toCover(entry.coverImage),
    date: dateFormatters[locale].format(new Date(entry.date)),
    featured: Boolean(entry.featured),
    id: entry.id,
    location: entry.location || null,
    readingTime: readingTimeLabel(entry.content, dictionary.journal.readingTime),
    shortDescription: entry.shortDescription,
    slug: entry.slug,
    tags: (entry.tags ?? []).slice(0, MAX_TAGS).map((tag) => tag.value),
    title: entry.title,
  }
}

/** The categories in use, once each, in their admin order. */
export function journalCategories(entries: Journal[]): JournalCardCategory[] {
  const seen = new Map<number, Category>()

  for (const entry of entries) {
    const category = resolveCategory(entry)

    if (category) {
      seen.set(category.id, category)
    }
  }

  return Array.from(seen.values())
    .sort((a, b) => compareOrderKeys(a._order, b._order) || a.name.localeCompare(b.name))
    .map(({ id, name }) => ({ id, name }))
}
