import { cleanup, render, screen } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

import ProjectDetailPage from '@/app/(frontend)/[locale]/projects/[slug]/page'
import { buttonClassName } from '@/components/ui/Button'
import type { Locale } from '@/lib/locale'
import type { Project } from '@/payload-types'

/**
 * The buttons under a project's title (plan 039): the live site, then the
 * project's other links in the admin's order, then GitHub. The first one is
 * the page's primary button.
 */

const current = vi.hoisted(() => ({ project: {} as Record<string, unknown> }))

vi.mock('@/lib/queries', () => ({
  getAllProjects: vi.fn(async () => [current.project as unknown as Project]),
  getGlobalSettings: vi.fn(async () => null),
  getProject: vi.fn(async () => current.project),
  getRedirectDestination: vi.fn(async () => null),
  getSectionsVisibility: vi.fn(async () => null),
}))
vi.mock('next/navigation', () => ({
  notFound: vi.fn(),
  permanentRedirect: vi.fn(),
  usePathname: () => '/fr/projects/alpha',
  useRouter: () => ({ prefetch: vi.fn(), push: vi.fn() }),
}))

const base = {
  id: 1,
  shortDescription: 'En bref.',
  slug: 'alpha',
  technologies: [],
  title: 'Alpha',
}

const live = 'https://exemple.com'
const github = 'https://github.com/exemple/alpha'
const appStore = { id: 'a', label: 'App Store', url: 'https://apps.apple.com/app/id1' }
const figma = { id: 'b', label: 'Figma', url: 'https://figma.com/file/x' }

beforeEach(() => {
  vi.stubGlobal(
    'IntersectionObserver',
    class {
      observe() {}
      unobserve() {}
      disconnect() {}
    },
  )
  vi.stubGlobal('matchMedia', () => ({
    addEventListener() {},
    matches: true,
    removeEventListener() {},
  }))
})

afterEach(() => {
  cleanup()
  vi.restoreAllMocks()
  vi.unstubAllGlobals()
})

const renderPage = async (fields: Record<string, unknown>, locale: Locale = 'fr') => {
  current.project = { ...base, ...fields }

  render(await ProjectDetailPage({ params: Promise.resolve({ locale, slug: 'alpha' }) }))
}

// The page's only links that open a new tab, with this fixture (no gallery, no
// write-up). Which of the two button styles each one wears is what makes it the
// primary button or not, so it is read from the same helper the site uses.
const buttons = () =>
  screen
    .queryAllByRole('link')
    .filter((link) => link.getAttribute('target') === '_blank')
    .map((link) => ({
      href: link.getAttribute('href'),
      name: link.textContent,
      variant:
        link.className === buttonClassName('primary')
          ? 'primary'
          : link.className === buttonClassName('secondary')
            ? 'secondary'
            : link.className,
    }))

const button = (name: string, href: string, variant: 'primary' | 'secondary' = 'secondary') => ({
  href,
  name,
  variant,
})

describe('project page links', () => {
  it.each([
    ['fr', 'Voir le site ↗'],
    ['en', 'Live demo ↗'],
  ] as const)(
    'are the live site, the other links in order, then GitHub in %s',
    async (locale, liveName) => {
      await renderPage({ githubUrl: github, links: [figma, appStore], liveUrl: live }, locale)

      expect(buttons()).toEqual([
        button(liveName, live, 'primary'),
        button('Figma ↗', figma.url),
        button('App Store ↗', appStore.url),
        button('GitHub ↗', github),
      ])
    },
  )

  it('makes the first other link primary when there is no live site', async () => {
    await renderPage({ githubUrl: github, links: [appStore, figma] })

    expect(buttons()).toEqual([
      button('App Store ↗', appStore.url, 'primary'),
      button('Figma ↗', figma.url),
      button('GitHub ↗', github),
    ])
  })

  it('show when the project has neither a live site nor a repository', async () => {
    await renderPage({ links: [appStore] })

    expect(buttons()).toEqual([button('App Store ↗', appStore.url, 'primary')])
  })

  // A draft in preview: autosave stores rows as they are typed.
  it('leave out the incomplete rows, the primary button going to the first complete one', async () => {
    await renderPage({
      githubUrl: github,
      links: [
        { id: 'no-url', label: 'Sans adresse', url: null },
        { id: 'empty-url', label: 'Adresse vide', url: '' },
        { id: 'no-label', label: null, url: 'https://exemple.com/sans-libelle' },
        { id: 'empty-label', label: '', url: 'https://exemple.com/libelle-vide' },
        { id: 'new' },
        figma,
      ],
    })

    expect(buttons()).toEqual([button('Figma ↗', figma.url, 'primary'), button('GitHub ↗', github)])
  })

  it('both show when they share an address, without a React key warning', async () => {
    const errors = vi.spyOn(console, 'error')

    await renderPage({
      links: [
        { id: 'a', label: 'Démo', url: live },
        { id: 'b', label: 'Vidéo', url: live },
      ],
      liveUrl: live,
    })

    expect(buttons()).toEqual([
      button('Voir le site ↗', live, 'primary'),
      button('Démo ↗', live),
      button('Vidéo ↗', live),
    ])
    expect(errors.mock.calls.map(String).filter((call) => /\bkey\b/.test(call))).toEqual([])
  })

  // Already true before plan 039, and has to stay so.
  it.each([
    ['no links field', {}],
    ['null links', { links: null }],
    ['an empty list', { links: [] }],
    ['only an incomplete row', { links: [{ id: 'new' }] }],
  ])('are the live site and GitHub as before with %s', async (_, fields) => {
    await renderPage({ ...fields, githubUrl: github, liveUrl: live })

    expect(buttons()).toEqual([
      button('Voir le site ↗', live, 'primary'),
      button('GitHub ↗', github),
    ])
  })

  it('are none at all for a project with no address', async () => {
    await renderPage({})

    expect(buttons()).toEqual([])
  })
})
