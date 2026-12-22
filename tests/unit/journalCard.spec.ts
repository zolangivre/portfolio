import { describe, expect, it, vi } from 'vitest'

import { getDictionary } from '@/lib/i18n/dictionary'
import { journalCategories, toJournalCard } from '@/lib/journalCard'
import { textToLexicalParagraphs } from '@/lib/richText'
import type { Category, Journal, Media } from '@/payload-types'

const fr = getDictionary('fr')
const en = getDictionary('en')

/** A body of `count` words: the site reads 200 a minute. */
const words = (count: number) =>
  textToLexicalParagraphs(Array.from({ length: count }, () => 'mot').join(' '))

const category = (id: number, name: string, order?: string): Category =>
  ({
    _order: order,
    group: 'journal',
    id,
    name,
    slug: `categorie-${id}`,
  }) as Category

const variant = (width: number) => ({ url: `https://media.test/a-w${width}.webp`, width })

const cover = {
  alt: 'Une crête au lever du jour',
  height: 1080,
  id: 5,
  mimeType: 'image/webp',
  placeholder: 'data:image/webp;base64,AAAA',
  sizes: { w480: variant(480), w960: variant(960) },
  url: 'https://media.test/a.webp',
  width: 1920,
} as unknown as Media

const entry = (extra: Record<string, unknown> = {}) =>
  ({
    category: category(3, 'Voyage', 'a0'),
    content: words(600),
    coverImage: cover,
    createdAt: '2026-04-13T00:00:00.000Z',
    date: '2026-04-12T12:00:00.000Z',
    featured: true,
    gallery: [{ ...cover, id: 6, url: 'https://media.test/galerie.webp' }],
    id: 11,
    location: 'Chamonix',
    shortDescription: 'Trois jours en altitude.',
    slug: 'traversee',
    tags: [
      { id: 't1', value: 'neige' },
      { id: 't2', value: 'refuge' },
    ],
    title: 'La traversée',
    updatedAt: '2026-04-13T00:00:00.000Z',
    ...extra,
  }) as unknown as Journal

describe('toJournalCard', () => {
  // Strict and whole: any field beyond these would be sent to the browser.
  it('keeps what a card shows and nothing else, in French', () => {
    expect(toJournalCard(entry(), 'fr', fr)).toStrictEqual({
      category: { id: 3, name: 'Voyage' },
      cover: {
        alt: 'Une crête au lever du jour',
        placeholder: 'data:image/webp;base64,AAAA',
        src: 'https://media.test/a.webp#w=480,960',
      },
      date: '12 avril 2026',
      featured: true,
      id: 11,
      location: 'Chamonix',
      readingTime: '3 min de lecture',
      shortDescription: 'Trois jours en altitude.',
      slug: 'traversee',
      tags: ['neige', 'refuge'],
      title: 'La traversée',
    })
  })

  it('formats the date and the reading time in English', () => {
    const card = toJournalCard(entry(), 'en', en)

    expect(card.date).toBe('April 12, 2026')
    expect(card.readingTime).toBe('3 min read')
  })

  it('carries neither the body nor the gallery', () => {
    const sent = JSON.stringify(
      toJournalCard(entry({ content: textToLexicalParagraphs('corps-secret') }), 'fr', fr),
    )

    expect(sent).not.toContain('corps-secret')
    expect(sent).not.toContain('galerie.webp')
  })

  // The stored value is a calendar day: the server's time zone must not move it.
  it.each([
    ['America/Los_Angeles', '2026-04-12T00:30:00.000Z'],
    ['Pacific/Kiritimati', '2026-04-12T23:30:00.000Z'],
  ])('reads the date in UTC when the server is in %s', async (timeZone, date) => {
    vi.stubEnv('TZ', timeZone)
    // The formatters may be built when the module loads.
    vi.resetModules()
    const fresh = await import('@/lib/journalCard')

    expect(fresh.toJournalCard(entry({ date }), 'fr', fr).date).toBe('12 avril 2026')
    expect(fresh.toJournalCard(entry({ date }), 'en', en).date).toBe('April 12, 2026')
  })

  it.each([
    ['a one-minute read', words(200), null],
    ['a two-minute read', words(300), '2 min de lecture'],
    ['no body', null, null],
  ])('labels the reading time of %s', (_label, content, expected) => {
    expect(toJournalCard(entry({ content }), 'fr', fr).readingTime).toBe(expected)
  })

  it('keeps the first four tags', () => {
    const tags = ['un', 'deux', 'trois', 'quatre', 'cinq', 'six'].map((value) => ({ value }))

    expect(toJournalCard(entry({ tags }), 'fr', fr).tags).toStrictEqual([
      'un',
      'deux',
      'trois',
      'quatre',
    ])
  })

  it.each([null, undefined, []])('has no tag when the entry has %j', (tags) => {
    expect(toJournalCard(entry({ tags }), 'fr', fr).tags).toStrictEqual([])
  })

  it.each([null, undefined])('has a null location and is not featured with %s', (value) => {
    const card = toJournalCard(entry({ featured: value, location: value }), 'fr', fr)

    expect(card.location).toBeNull()
    expect(card.featured).toBe(false)
  })

  it.each([
    ['no cover', null],
    ['an unpopulated cover', 5],
    ['a media without url', { ...cover, url: null }],
  ])('has a null cover with %s', (_label, coverImage) => {
    expect(toJournalCard(entry({ coverImage }), 'fr', fr).cover).toBeNull()
  })

  it('has a null placeholder when the media has none', () => {
    const card = toJournalCard(entry({ coverImage: { ...cover, placeholder: null } }), 'fr', fr)

    expect(card.cover?.placeholder).toBeNull()
    expect(card.cover?.src).toBe('https://media.test/a.webp#w=480,960')
  })

  it.each([
    ['a bare id', 3],
    ['null', null],
  ])('has a null category when it is %s', (_label, value) => {
    expect(toJournalCard(entry({ category: value }), 'fr', fr).category).toBeNull()
  })
})

describe('journalCategories', () => {
  const inCategory = (value: unknown) => entry({ category: value })

  it('lists each category once, by drag-and-drop order then name', () => {
    const travel = category(1, 'Voyage', 'a0')
    const sport = category(2, 'Sport', 'a1')
    const events = category(3, 'Événements', 'a2')
    const discoveries = category(4, 'Découvertes', 'a2')
    // Never ordered: after all the others.
    const awards = category(5, 'Accomplissements')

    expect(
      journalCategories(
        [awards, events, sport, travel, discoveries, sport, travel].map(inCategory),
      ),
    ).toStrictEqual([
      { id: 1, name: 'Voyage' },
      { id: 2, name: 'Sport' },
      { id: 4, name: 'Découvertes' },
      { id: 3, name: 'Événements' },
      { id: 5, name: 'Accomplissements' },
    ])
  })

  it('leaves out categories that were not resolved', () => {
    expect(
      journalCategories([inCategory(7), inCategory(null), inCategory(category(2, 'Sport', 'a1'))]),
    ).toStrictEqual([{ id: 2, name: 'Sport' }])
  })

  it('is empty without entries', () => {
    expect(journalCategories([])).toStrictEqual([])
  })
})
