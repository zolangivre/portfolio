import { cleanup, render, screen, within } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

import { ProjectsSection } from '@/components/sections/ProjectsSection'
import { buttonClassName } from '@/components/ui/Button'
import { getDictionary } from '@/lib/i18n/dictionary'
import type { Locale } from '@/lib/locale'
import { textToLexicalParagraphs } from '@/lib/richText'
import type { Project } from '@/payload-types'

/**
 * The projects of the home page: the featured ones, or the first three when
 * none is, and the way to all of them.
 */

const content = {
  description: textToLexicalParagraphs('Une sélection.'),
  eyebrow: 'Travaux',
  title: 'Mes projets',
}

const project = (id: number, title: string, featured = false) =>
  ({
    createdAt: '2026-01-01T00:00:00.000Z',
    description: null,
    featured,
    id,
    shortDescription: `${title}, en bref.`,
    slug: `projet-${id}`,
    technologies: [],
    title,
    updatedAt: '2026-01-01T00:00:00.000Z',
  }) as unknown as Project

type Layout = 'large' | 'grid' | null

const mount = (projects: Project[], locale: Locale = 'fr', layout?: Layout) =>
  render(
    <ProjectsSection
      content={content}
      dictionary={getDictionary(locale)}
      layout={layout}
      locale={locale}
      projects={projects}
    />,
  )

const cardTitles = () =>
  screen.queryAllByRole('heading', { level: 3 }).map((heading) => heading.textContent)

const card = (id: number) => document.getElementById(`project-projet-${id}`)!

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

describe('ProjectsSection', () => {
  it('is the #projects section, named by the heading written in the admin', () => {
    mount([project(1, 'Alpha', true)])

    const region = screen.getByRole('region', { name: content.title })

    expect(region.id).toBe('projects')
    expect(within(region).getByText(content.eyebrow)).toBeDefined()
    expect(within(region).getByText('Une sélection.')).toBeDefined()
  })

  it('shows every featured project and no other, in the admin order', () => {
    mount([
      project(1, 'Alpha'),
      project(2, 'Beta', true),
      project(3, 'Gamma', true),
      project(4, 'Delta'),
      project(5, 'Epsilon', true),
      project(6, 'Zeta', true),
    ])

    expect(cardTitles()).toStrictEqual(['Beta', 'Gamma', 'Epsilon', 'Zeta'])
  })

  it('does not fill up to three when fewer are featured', () => {
    mount([project(1, 'Alpha'), project(2, 'Beta', true), project(3, 'Gamma')])

    expect(cardTitles()).toStrictEqual(['Beta'])
  })

  it('keeps the wide presentation for the featured projects', () => {
    mount([project(1, 'Alpha', true), project(2, 'Beta', true)])

    for (const id of [1, 2]) {
      // The wide card has a second, pointer-only link around its media.
      expect(card(id).querySelector('a[aria-hidden="true"]'), String(id)).not.toBeNull()
      expect(card(id).closest('.project-grid'), String(id)).toBeNull()
    }
  })

  it('shows the first three of the admin order, as normal cards, when none is featured', () => {
    mount([
      project(1, 'Alpha'),
      project(2, 'Beta'),
      project(3, 'Gamma'),
      project(4, 'Delta'),
      project(5, 'Epsilon'),
    ])

    expect(cardTitles()).toStrictEqual(['Alpha', 'Beta', 'Gamma'])

    for (const id of [1, 2, 3]) {
      expect(card(id).closest('.project-grid'), String(id)).not.toBeNull()
      expect(card(id).querySelector('a[aria-hidden="true"]'), String(id)).toBeNull()
    }
  })

  it.each([
    ['fr', 'Autres projets'],
    ['en', 'Other projects'],
  ] as const)('has no second grid under its own heading in %s', (locale, heading) => {
    mount([project(1, 'Alpha', true), project(2, 'Beta')], locale)

    expect(screen.queryByText(heading)).toBeNull()
    expect(cardTitles()).toStrictEqual(['Alpha'])
  })

  it.each([
    ['fr', 'À la une'],
    ['en', 'Featured'],
  ] as const)('shows no featured badge in %s', (locale, badge) => {
    mount([project(1, 'Alpha', true), project(2, 'Beta', true)], locale)

    expect(cardTitles()).toStrictEqual(['Alpha', 'Beta'])
    expect(screen.queryByText(badge)).toBeNull()
  })

  it.each([
    ['fr', 'Voir tous les projets →', '/fr/projects'],
    ['en', 'See all projects →', '/en/projects'],
  ] as const)('leads to every project in %s, under the cards', (locale, name, href) => {
    mount([project(1, 'Alpha', true), project(2, 'Beta', true)], locale)

    const link = screen.getByRole('link', { name })
    const lastCard = screen.getByRole('heading', { level: 3, name: 'Beta' })

    expect(link.getAttribute('href')).toBe(href)
    expect(link.className).toBe(buttonClassName('secondary', 'mt-8'))
    expect(lastCard.compareDocumentPosition(link) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy()
  })

  it('offers the button with the three first projects too', () => {
    mount([project(1, 'Alpha'), project(2, 'Beta')])

    expect(screen.getByRole('link', { name: 'Voir tous les projets →' }).getAttribute('href')).toBe(
      '/fr/projects',
    )
  })

  it('names the shelf dots after the projects shown', () => {
    mount([project(1, 'Alpha', true), project(2, 'Beta'), project(3, 'Gamma', true)])

    const dots = within(screen.getByRole('group', { name: 'Aller à un projet' })).getAllByRole(
      'button',
    )

    expect(dots.map((dot) => dot.getAttribute('aria-label'))).toStrictEqual(['Alpha', 'Gamma'])
  })

  it.each([
    ['fr', 'Aucun projet n’a encore été publié.'],
    ['en', 'No projects have been published yet.'],
  ] as const)('says nothing is published in %s, without the button', (locale, message) => {
    mount([], locale)

    expect(screen.getByText(message)).toBeDefined()
    expect(screen.queryByRole('link')).toBeNull()
  })
})

describe('ProjectsSection layout', () => {
  const featuredRun = [
    project(1, 'Alpha'),
    project(2, 'Beta', true),
    project(3, 'Gamma', true),
    project(4, 'Delta'),
    project(5, 'Epsilon', true),
    project(6, 'Zeta', true),
  ]

  it.each(['large', null] as const)('keeps the wide cards with %s', (layout) => {
    mount(featuredRun, 'fr', layout)

    expect(cardTitles()).toStrictEqual(['Beta', 'Gamma', 'Epsilon', 'Zeta'])

    for (const id of [2, 3, 5, 6]) {
      expect(card(id).querySelector('a[aria-hidden="true"]'), String(id)).not.toBeNull()
      expect(card(id).closest('.project-grid'), String(id)).toBeNull()
    }
  })

  it('shows the same featured projects, in the same order, as normal cards of the grid', () => {
    mount(featuredRun, 'fr', 'grid')

    expect(cardTitles()).toStrictEqual(['Beta', 'Gamma', 'Epsilon', 'Zeta'])

    for (const id of [2, 3, 5, 6]) {
      expect(card(id).closest('.project-grid.shelf'), String(id)).not.toBeNull()
      expect(card(id).querySelector('a[aria-hidden="true"]'), String(id)).toBeNull()
    }
  })

  it.each([
    ['fr', 'À la une'],
    ['en', 'Featured'],
  ] as const)('puts no featured badge in the grid in %s', (locale, badge) => {
    mount([project(1, 'Alpha', true), project(2, 'Beta', true)], locale, 'grid')

    // In the grid first: the wide cards have no badge either.
    expect(card(1).closest('.project-grid')).not.toBeNull()
    expect(screen.queryByText(badge)).toBeNull()
  })

  it.each(['large', 'grid'] as const)(
    'shows the grid of the first three with %s when none is featured',
    (layout) => {
      mount(
        [project(1, 'Alpha'), project(2, 'Beta'), project(3, 'Gamma'), project(4, 'Delta')],
        'fr',
        layout,
      )

      expect(cardTitles()).toStrictEqual(['Alpha', 'Beta', 'Gamma'])

      for (const id of [1, 2, 3]) {
        expect(card(id).closest('.project-grid.shelf'), String(id)).not.toBeNull()
        expect(card(id).querySelector('a[aria-hidden="true"]'), String(id)).toBeNull()
      }
    },
  )
})
