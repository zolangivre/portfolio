import { cleanup, render, screen, within } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

import { JournalPreviewSection } from '@/components/sections/JournalPreviewSection'
import { getDictionary } from '@/lib/i18n/dictionary'
import type { Locale } from '@/lib/locale'
import { textToLexicalParagraphs } from '@/lib/richText'
import type { Journal } from '@/payload-types'

/** The journal preview of the home page: three entries at most, and the way to the rest. */

const content = {
  description: textToLexicalParagraphs('Voyages et judo.'),
  eyebrow: 'Hors du code',
  title: 'Mon journal',
}

const entry = (id: number, title: string, featured = false) =>
  ({
    category: { id: 1, name: 'Voyage' },
    content: textToLexicalParagraphs('Le texte.'),
    createdAt: '2026-01-01T00:00:00.000Z',
    date: '2026-01-15T00:00:00.000Z',
    featured,
    id,
    shortDescription: `${title}, en bref.`,
    slug: `entree-${id}`,
    title,
    updatedAt: '2026-01-01T00:00:00.000Z',
  }) as unknown as Journal

const mount = (entries: Journal[], locale: Locale = 'fr') =>
  render(
    <JournalPreviewSection
      content={content}
      dictionary={getDictionary(locale)}
      entries={entries}
      locale={locale}
    />,
  )

const cardTitles = () =>
  screen.getAllByRole('heading', { level: 3 }).map((heading) => heading.textContent)

beforeEach(() => {
  // Cards reveal on scroll into view; jsdom has no IntersectionObserver.
  vi.stubGlobal(
    'IntersectionObserver',
    class {
      observe() {}
      unobserve() {}
      disconnect() {}
    },
  )
})

afterEach(() => {
  cleanup()
  vi.unstubAllGlobals()
})

describe('JournalPreviewSection', () => {
  it('is the #journal section, named by the journal heading', () => {
    mount([entry(1, 'Népal')])

    const region = screen.getByRole('region', { name: content.title })

    expect(region.id).toBe('journal')
    expect(within(region).getByRole('heading', { level: 2, name: content.title })).toBeDefined()
    expect(within(region).getByText(content.eyebrow)).toBeDefined()
    expect(within(region).getByText('Voyages et judo.')).toBeDefined()
  })

  it('shows three entries at most, the first of the admin order', () => {
    mount([
      entry(1, 'Népal'),
      entry(2, 'Vietnam'),
      entry(3, 'Malaisie'),
      entry(4, 'Judo'),
      entry(5, 'Course'),
    ])

    expect(cardTitles()).toStrictEqual(['Népal', 'Vietnam', 'Malaisie'])
  })

  it('puts the featured entries first, each group in the admin order', () => {
    mount([
      entry(1, 'Népal'),
      entry(2, 'Vietnam', true),
      entry(3, 'Malaisie'),
      entry(4, 'Judo', true),
      entry(5, 'Course'),
    ])

    expect(cardTitles()).toStrictEqual(['Vietnam', 'Judo', 'Népal'])
  })

  it('keeps every entry when there are fewer than three', () => {
    mount([entry(1, 'Népal'), entry(2, 'Vietnam')])

    expect(cardTitles()).toStrictEqual(['Népal', 'Vietnam'])
  })

  it('links each card to the page of its entry', () => {
    mount([entry(1, 'Népal'), entry(2, 'Vietnam')])

    for (const [title, href] of [
      ['Népal', '/fr/journal/entree-1'],
      ['Vietnam', '/fr/journal/entree-2'],
    ]) {
      const link = screen.getByRole('heading', { level: 3, name: title }).closest('a')

      expect(link?.getAttribute('href'), title).toBe(href)
      expect(link?.textContent, title).toContain(`${title}, en bref.`)
    }
  })

  it.each([
    ['fr', 'À la une'],
    ['en', 'Featured'],
  ] as const)('shows no featured badge in %s, even on featured entries', (locale, badge) => {
    mount([entry(1, 'Népal', true), entry(2, 'Vietnam', true)], locale)

    expect(cardTitles()).toStrictEqual(['Népal', 'Vietnam'])
    expect(screen.queryByText(badge)).toBeNull()
  })

  it.each([
    ['fr', 'Voir tout le journal →', '/fr/journal'],
    ['en', 'See the whole journal →', '/en/journal'],
  ] as const)('leads to the whole journal in %s, under the cards', (locale, name, href) => {
    mount([entry(1, 'Népal'), entry(2, 'Vietnam')], locale)

    const link = screen.getByRole('link', { name })
    const lastCard = screen.getByRole('heading', { level: 3, name: 'Vietnam' })

    expect(link.getAttribute('href')).toBe(href)
    expect(lastCard.compareDocumentPosition(link) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy()
  })

  it.each([
    ['fr', 'Aller à une entrée'],
    ['en', 'Go to an entry'],
  ] as const)('names the shelf dots in %s, one per entry shown', (locale, name) => {
    mount(
      [entry(1, 'Népal'), entry(2, 'Vietnam'), entry(3, 'Malaisie'), entry(4, 'Judo', true)],
      locale,
    )

    const dots = within(screen.getByRole('group', { name })).getAllByRole('button')

    expect(dots.map((dot) => dot.getAttribute('aria-label'))).toStrictEqual([
      'Judo',
      'Népal',
      'Vietnam',
    ])
  })
})
