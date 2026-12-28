import { cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

import { ProjectCard } from '@/components/cards/ProjectCard'
import { ProjectsGrid } from '@/components/sections/ProjectsGrid'
import { getDictionary } from '@/lib/i18n/dictionary'
import type { Project } from '@/payload-types'

/**
 * The grid of /projects runs in the browser: it gets cards already rendered,
 * the categories and the few labels it shows, never project documents.
 */

const labels = {
  allCategoriesLabel: 'Tous',
  emptyState: 'Aucun projet n’a encore été publié.',
  filterAriaLabel: 'Filtrer les projets par catégorie',
}

const web = { id: 1, name: 'Web' }
const mobile = { id: 2, name: 'Mobile' }

const item = (id: number, title: string, categoryId: number | null) => ({
  card: <h3>{title}</h3>,
  categoryId,
  id,
})

const items = [item(11, 'Alpha', 2), item(12, 'Beta', 1), item(13, 'Gamma', null)]

const renderGrid = (list = items, categories = [web, mobile]) =>
  render(<ProjectsGrid categories={categories} items={list} labels={labels} />)

const titles = () =>
  screen.queryAllByRole('heading', { level: 3 }).map((heading) => heading.textContent)

const filter = () => screen.getByRole('group', { name: labels.filterAriaLabel })

const choose = (name: string) => fireEvent.click(within(filter()).getByRole('button', { name }))

const pressed = () =>
  within(filter())
    .getAllByRole('button')
    .filter((button) => button.getAttribute('aria-pressed') === 'true')
    .map((button) => button.textContent)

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

describe('ProjectsGrid', () => {
  it('shows every card in a project grid, in the order given', () => {
    renderGrid()

    expect(titles()).toStrictEqual(['Alpha', 'Beta', 'Gamma'])

    for (const heading of screen.getAllByRole('heading', { level: 3 })) {
      expect(heading.closest('.project-grid')).not.toBeNull()
    }
  })

  it('offers « Tous » and the categories in the order given, « Tous » pressed', () => {
    renderGrid()

    expect(
      within(filter())
        .getAllByRole('button')
        .map((button) => button.textContent),
    ).toStrictEqual(['Tous', 'Web', 'Mobile'])
    expect(pressed()).toStrictEqual(['Tous'])
  })

  it('keeps the cards of the chosen category only, then all of them again', async () => {
    renderGrid()

    choose('Web')
    await waitFor(() => expect(titles()).toStrictEqual(['Beta']))
    expect(pressed()).toStrictEqual(['Web'])

    choose('Mobile')
    await waitFor(() => expect(titles()).toStrictEqual(['Alpha']))
    expect(pressed()).toStrictEqual(['Mobile'])

    choose('Tous')
    await waitFor(() => expect(titles()).toStrictEqual(['Alpha', 'Beta', 'Gamma']))
    expect(pressed()).toStrictEqual(['Tous'])
  })

  it('has no filter with a single category', () => {
    renderGrid(items, [web])

    expect(screen.queryByRole('group')).toBeNull()
    expect(titles()).toStrictEqual(['Alpha', 'Beta', 'Gamma'])
  })

  it('shows the empty state without cards', () => {
    renderGrid([], [])

    expect(screen.getByText(labels.emptyState)).toBeDefined()
    expect(screen.queryByRole('group')).toBeNull()
  })

  it.each([
    ['fr', 'À la une'],
    ['en', 'Featured'],
  ] as const)('keeps the featured badge of the cards it is given, in %s', (locale, badge) => {
    const project = {
      featured: true,
      id: 1,
      shortDescription: 'En bref.',
      slug: 'alpha',
      title: 'Alpha',
    } as unknown as Project

    renderGrid(
      [
        {
          card: (
            <ProjectCard dictionary={getDictionary(locale)} locale={locale} project={project} />
          ),
          categoryId: null,
          id: 1,
        },
      ],
      [],
    )

    expect(screen.getByText(badge)).toBeDefined()
  })
})
