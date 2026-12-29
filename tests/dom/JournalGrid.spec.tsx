import { cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

import { JournalGrid } from '@/components/sections/JournalGrid'
import { getDictionary } from '@/lib/i18n/dictionary'

/**
 * The grid runs in the browser: it gets card models and the few labels it
 * shows, never journal documents or the dictionary, and renders from those.
 */

const { allCategoriesLabel, emptyState, featuredBadge, filterAriaLabel, tagsAriaLabel } =
  getDictionary('fr').journal
const labels = { allCategoriesLabel, emptyState, featuredBadge, filterAriaLabel, tagsAriaLabel }

const travel = { id: 1, name: 'Voyage' }
const sport = { id: 2, name: 'Sport' }

const full = {
  category: travel,
  cover: { alt: 'Une crête', placeholder: null, src: 'https://media.test/a.webp#w=480' },
  date: '12 avril 2026',
  featured: true,
  id: 11,
  location: 'Chamonix',
  readingTime: '3 min de lecture',
  shortDescription: 'Trois jours en altitude.',
  slug: 'traversee',
  tags: ['neige', 'refuge'],
  title: 'La traversée',
}

const bare = {
  category: sport,
  cover: null,
  date: '3 mai 2026',
  featured: false,
  id: 12,
  location: null,
  readingTime: null,
  shortDescription: 'Dix kilomètres.',
  slug: 'course',
  tags: [],
  title: 'La course',
}

const renderGrid = (cards = [full, bare], categories = [travel, sport]) => {
  const props = { cards, categories, labels, locale: 'fr' as const }

  return render(<JournalGrid {...props} />)
}

const card = (title: string) => screen.getByRole('heading', { name: title }).closest('a')!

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

describe('JournalGrid', () => {
  it('renders a card from its model', () => {
    renderGrid()

    const link = card('La traversée')

    expect(link.getAttribute('href')).toBe('/fr/journal/traversee')
    expect(link.closest('#entry-traversee')).not.toBeNull()
    expect(link.textContent).toContain('12 avril 2026 · Chamonix · 3 min de lecture')
    expect(link.textContent).toContain('Trois jours en altitude.')
    expect(within(link).getByText('Voyage')).toBeDefined()
    expect(within(link).getByText(featuredBadge)).toBeDefined()
    expect(within(link).getByRole('img', { name: 'Une crête' })).toBeDefined()
    expect(
      within(within(link).getByRole('list', { name: tagsAriaLabel }))
        .getAllByRole('listitem')
        .map((item) => item.textContent),
    ).toStrictEqual(['neige', 'refuge'])
  })

  // The page slides in: its cards have to be there already.
  it('shows its cards without waiting for an entrance', () => {
    renderGrid()

    expect(card('La traversée').closest('[style*="opacity"]')).toBeNull()
  })

  it('leaves out what the model has not', () => {
    renderGrid()

    const link = card('La course')

    expect(link.textContent).toContain('3 mai 2026')
    expect(link.textContent).not.toContain('·')
    expect(within(link).queryByRole('img')).toBeNull()
    expect(within(link).queryByRole('list')).toBeNull()
    expect(within(link).queryByText(featuredBadge)).toBeNull()
  })

  it('filters the cards on the categories it is given, in their order', async () => {
    renderGrid()

    const filter = screen.getByRole('group', { name: filterAriaLabel })

    expect(
      within(filter)
        .getAllByRole('button')
        .map((button) => button.textContent),
    ).toStrictEqual(['Tout', 'Voyage', 'Sport'])

    fireEvent.click(within(filter).getByRole('button', { name: 'Sport' }))

    await waitFor(() => expect(screen.queryByRole('heading', { name: 'La traversée' })).toBeNull())
    expect(screen.getByRole('heading', { name: 'La course' })).toBeDefined()
  })

  it('shows the empty state without cards', () => {
    renderGrid([], [])

    expect(screen.getByText(emptyState)).toBeDefined()
    expect(screen.queryByRole('group')).toBeNull()
  })
})
