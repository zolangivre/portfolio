import { cleanup, render, screen, within } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

import ErrorBoundary from '@/app/(frontend)/[locale]/projects/error'
import OpengraphImage, {
  generateImageMetadata,
} from '@/app/(frontend)/[locale]/projects/opengraph-image'
import ProjectsPage, { generateMetadata, revalidate } from '@/app/(frontend)/[locale]/projects/page'
import { RouteCopyProvider } from '@/components/providers/RouteCopyProvider'
import { getDictionary } from '@/lib/i18n/dictionary'
import type { Locale } from '@/lib/locale'
import { renderOgImage } from '@/lib/og'
import { getAllProjects, getSectionsContent, getSectionsVisibility } from '@/lib/queries'
import type { Category, Project } from '@/payload-types'

/** /{locale}/projects: every published project, with its own texts. */

vi.mock('@/lib/queries', () => ({
  getAllProjects: vi.fn(),
  getGlobalSettings: vi.fn(async () => ({ name: 'Nom du site' })),
  getSectionsContent: vi.fn(),
  getSectionsVisibility: vi.fn(),
}))
vi.mock('@/lib/og', () => ({
  OG_CONTENT_TYPE: 'image/png',
  OG_SIZE: { height: 630, width: 1200 },
  renderOgImage: vi.fn(),
}))
vi.mock('next/navigation', () => ({
  notFound: vi.fn(() => {
    throw new Error('NEXT_NOT_FOUND')
  }),
  usePathname: () => '/fr/projects',
}))
vi.mock('@sentry/nextjs', () => ({ captureException: vi.fn() }))

const category = (id: number, name: string, order: string) =>
  ({ _order: order, id, name }) as Category

const web = category(1, 'Web', 'a0')
const mobile = category(2, 'Mobile', 'a1')

const project = (id: number, title: string, extra: Partial<Project> = {}) =>
  ({
    createdAt: '2026-01-01T00:00:00.000Z',
    featured: false,
    id,
    shortDescription: `${title}, en bref.`,
    slug: `projet-${id}`,
    technologies: [],
    title,
    updatedAt: '2026-01-01T00:00:00.000Z',
    ...extra,
  }) as unknown as Project

const projects = [
  project(1, 'Alpha', { category: mobile }),
  project(2, 'Beta', { category: web, featured: true }),
  project(3, 'Gamma', { category: mobile }),
  project(4, 'Delta', { featured: true }),
]

// The home page's heading, which this page must not take.
const homeHeading = { eyebrow: 'Accueil', title: 'Titre de l’accueil' }

/** The CMS answers in the language it is asked for, with this page's own group. */
const cms = (projectsPage: Partial<Record<Locale, Record<string, string | null>>> = {}) =>
  vi
    .mocked(getSectionsContent)
    .mockImplementation(
      async (locale = 'fr') =>
        ({ projects: homeHeading, projectsPage: projectsPage[locale] }) as never,
    )

const params = (locale: Locale) => Promise.resolve({ locale })

const mount = async (locale: Locale = 'fr') =>
  render(await ProjectsPage({ params: params(locale) }))

const titles = () =>
  screen.queryAllByRole('heading', { level: 3 }).map((heading) => heading.textContent)

beforeEach(() => {
  vi.mocked(getAllProjects).mockResolvedValue(projects)
  vi.mocked(getSectionsVisibility).mockResolvedValue({ projects: true } as never)
  cms()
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
  vi.clearAllMocks()
  vi.unstubAllGlobals()
})

describe('projects page', () => {
  it.each([
    [
      'fr',
      'Tous les projets',
      'Réalisations',
      'Tous mes projets, des produits en ligne aux travaux archivés.',
    ],
    ['en', 'All projects', 'Work', 'Everything I’ve built, from live products to archived work.'],
  ] as const)(
    'has its own heading in %s, naming the section',
    async (locale, title, eyebrow, text) => {
      await mount(locale)

      const region = screen.getByRole('region', { name: title })

      expect(within(region).getByRole('heading', { level: 1, name: title })).toBeDefined()
      expect(screen.getAllByRole('heading', { level: 1 })).toHaveLength(1)
      expect(within(region).getByText(eyebrow)).toBeDefined()
      expect(within(region).getByText(text)).toBeDefined()
    },
  )

  // An entrance starts at `opacity: 0` in the served HTML: the title would stay
  // hidden until hydration.
  it('shows its title, intro, filter and cards without waiting for an entrance', async () => {
    await mount()

    const shown = [
      screen.getByRole('heading', { level: 1 }),
      screen.getByText('Tous mes projets, des produits en ligne aux travaux archivés.'),
      screen.getByRole('group', { name: 'Filtrer les projets par catégorie' }),
      ...screen.getAllByRole('heading', { level: 3 }),
    ]

    for (const element of shown) {
      expect(element.closest('[style*="opacity"]'), element.textContent!).toBeNull()
    }
  })

  it('shows every project, the featured ones first, as normal cards with their badge', async () => {
    await mount()

    expect(titles()).toStrictEqual(['Beta', 'Delta', 'Alpha', 'Gamma'])
    expect(screen.getAllByText('À la une')).toHaveLength(2)

    for (const heading of screen.getAllByRole('heading', { level: 3 })) {
      const card = heading.closest('[id^="project-"]')!

      expect(card.closest('.project-grid'), heading.textContent!).not.toBeNull()
      // No wide card: that one has a second, pointer-only link on its media.
      expect(card.querySelector('a[aria-hidden="true"]'), heading.textContent!).toBeNull()
    }
  })

  it('filters on the categories in use, in their admin order', async () => {
    await mount()

    const filter = screen.getByRole('group', { name: 'Filtrer les projets par catégorie' })

    expect(
      within(filter)
        .getAllByRole('button')
        .map((button) => button.textContent),
    ).toStrictEqual(['Tous', 'Web', 'Mobile'])
  })

  it('says nothing is published when there is no project', async () => {
    vi.mocked(getAllProjects).mockResolvedValue([])

    await mount()

    expect(screen.getByText('Aucun projet n’a encore été publié.')).toBeDefined()
  })

  it('does not exist when the projects section is turned off', async () => {
    vi.mocked(getSectionsVisibility).mockResolvedValue({ projects: false } as never)

    await expect(ProjectsPage({ params: params('fr') })).rejects.toThrow('NEXT_NOT_FOUND')
  })

  it('is revalidated daily', () => {
    expect(revalidate).toBe(86400)
  })

  it.each([
    ['fr', 'Tous les projets'],
    ['en', 'All projects'],
  ] as const)('is its own canonical in %s, with both languages', async (locale, title) => {
    const metadata = await generateMetadata({ params: params(locale) })

    expect(metadata.title).toBe(title)
    expect(metadata.alternates).toEqual({
      canonical: `/${locale}/projects`,
      languages: { en: '/en/projects', fr: '/fr/projects', 'x-default': '/fr/projects' },
    })
    expect(metadata.openGraph).toMatchObject({
      siteName: 'Nom du site',
      url: `/${locale}/projects`,
    })
  })

  it.each([
    ['fr', 'Tous les projets', '4 projets'],
    ['en', 'All projects', '4 projects'],
  ] as const)('counts the projects on its %s share image', async (locale, title, count) => {
    await OpengraphImage({ params: params(locale) })
    const [image] = await generateImageMetadata({ params: { locale } })

    expect(vi.mocked(renderOgImage).mock.calls[0]![0]).toMatchObject({ meta: [count], title })
    expect(image!.alt).toBe(title)
  })

  describe('texts written in the admin', () => {
    const written = {
      en: { description: 'Intro from the admin.', eyebrow: 'Kicker', title: 'Admin title' },
      fr: { description: 'Intro de l’admin.', eyebrow: 'Surtitre saisi', title: 'Titre saisi' },
    }
    const locales = ['fr', 'en'] as const

    /** What the page, its metadata and its share image say. */
    const everywhere = async (locale: Locale) => {
      await mount(locale)
      const metadata = await generateMetadata({ params: params(locale) })
      await OpengraphImage({ params: params(locale) })
      const [image] = await generateImageMetadata({ params: { locale } })

      return { alt: image!.alt, image: vi.mocked(renderOgImage).mock.calls[0]![0], metadata }
    }

    const expectHeader = ({ description, eyebrow, title }: (typeof written)['fr']) => {
      const region = screen.getByRole('region', { name: title })

      expect(within(region).getByRole('heading', { level: 1, name: title })).toBeDefined()
      expect(within(region).getByText(eyebrow)).toBeDefined()
      expect(within(region).getByText(description)).toBeDefined()
    }

    it.each(locales)('head the page in %s', async (locale) => {
      cms(written)

      await mount(locale)

      expectHeader(written[locale])
    })

    it.each(locales)('are its title and description for search, in %s', async (locale) => {
      cms(written)
      const { description, title } = written[locale]

      const metadata = await generateMetadata({ params: params(locale) })

      expect(metadata).toMatchObject({
        description,
        openGraph: { description, title },
        title,
        twitter: { description, title },
      })
    })

    it.each(locales)('are on its share image and alt text, in %s', async (locale) => {
      cms(written)
      const { eyebrow, title } = written[locale]

      await OpengraphImage({ params: params(locale) })
      const [image] = await generateImageMetadata({ params: { locale } })

      expect(vi.mocked(renderOgImage).mock.calls[0]![0]).toMatchObject({ eyebrow, title })
      expect(image!.alt).toBe(title)
    })

    it('are completed field by field by the dictionary, everywhere', async () => {
      cms({ fr: { description: '   ', eyebrow: null, title: 'Titre saisi' } })
      const { pageDescription, pageEyebrow } = getDictionary('fr').projects

      const { alt, image, metadata } = await everywhere('fr')

      expectHeader({ description: pageDescription, eyebrow: pageEyebrow, title: 'Titre saisi' })
      expect(metadata).toMatchObject({ description: pageDescription, title: 'Titre saisi' })
      expect(image).toMatchObject({ eyebrow: pageEyebrow, title: 'Titre saisi' })
      expect(alt).toBe('Titre saisi')
    })

    it.each([
      ['nothing is written', () => cms()],
      [
        'only spaces are written',
        () => cms({ fr: { description: ' ', eyebrow: ' ', title: ' ' } }),
      ],
      [
        'the CMS cannot be read',
        () => vi.mocked(getSectionsContent).mockResolvedValue(null as never),
      ],
    ])('leave the dictionary ones when %s, never the home page’s', async (_, arrange) => {
      arrange()
      const { pageDescription, pageEyebrow, pageTitle } = getDictionary('fr').projects

      const { alt, image, metadata } = await everywhere('fr')

      expectHeader({ description: pageDescription, eyebrow: pageEyebrow, title: pageTitle })
      expect(metadata).toMatchObject({ description: pageDescription, title: pageTitle })
      expect(image).toMatchObject({ eyebrow: pageEyebrow, title: pageTitle })
      expect(alt).toBe(pageTitle)
      expect(screen.queryByText(homeHeading.eyebrow)).toBeNull()
      expect(screen.queryByText(homeHeading.title)).toBeNull()
      expect(JSON.stringify([alt, image, metadata])).not.toContain(homeHeading.title)
    })
  })

  it('shows the site error screen when it fails', () => {
    vi.spyOn(console, 'error').mockImplementation(() => {})
    const { notFound, routeError } = getDictionary('fr')

    render(
      <RouteCopyProvider notFound={notFound} routeError={routeError}>
        <ErrorBoundary error={new Error('boom')} reset={() => {}} />
      </RouteCopyProvider>,
    )

    expect(screen.getByRole('heading', { level: 1, name: routeError.title })).toBeDefined()
  })
})
