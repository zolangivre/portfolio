import { cleanup, render, screen, within } from '@testing-library/react'
import type { ReactNode } from 'react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

import { Header } from '@/components/layout/Header'
import { IndexRail } from '@/components/layout/IndexRail'
import type { HomeSectionKey } from '@/lib/homeOrder'
import { getDictionary } from '@/lib/i18n/dictionary'
import type { Locale } from '@/lib/locale'
import { navItems, railItems } from '@/lib/nav'
import type { SectionsVisibility } from '@/payload-types'

/**
 * The projects and the journal have one header link each: their section on the
 * home page, their own page from everywhere else.
 */

const usePathname = vi.hoisted(() => vi.fn<() => string>())

vi.mock('next/navigation', () => ({ usePathname }))

// Scrolling, theme and drawer behaviour: not under test. NavScrollSpy stays
// real, as it is what underlines the current link.
vi.mock('@/components/layout/HashScrollHandler', () => ({ HashScrollHandler: () => null }))
vi.mock('@/components/layout/HeaderScrollWatcher', () => ({ HeaderScrollWatcher: () => null }))
vi.mock('@/components/layout/RouteScrollManager', () => ({ RouteScrollManager: () => null }))
vi.mock('@/components/layout/TransitionClicks', () => ({ TransitionClicks: () => null }))
vi.mock('@/components/layout/NavIndicator', () => ({ NavIndicator: () => null }))
vi.mock('@/components/layout/LanguageSwitcher', () => ({ LanguageSwitcher: () => null }))
vi.mock('@/components/layout/ThemeToggle', () => ({ ThemeToggle: () => null }))
vi.mock('@/components/layout/LogoLink', () => ({ LogoLink: () => null }))
vi.mock('@/components/layout/MobileNavToggle', () => ({
  MobileNavToggle: ({ children }: { children: ReactNode }) => <>{children}</>,
}))

// Labels of the CMS, deliberately unlike the dictionary's.
const labels = { en: 'My work', fr: 'Mes travaux' }

type ItemsOptions = {
  hasJournalEntries?: boolean
  projectsHref?: string
  sections?: Partial<SectionsVisibility> | null
}

const itemsOf = (
  locale: Locale,
  { hasJournalEntries = true, projectsHref = '#projects', sections = null }: ItemsOptions = {},
) =>
  navItems({
    hasJournalEntries,
    items: [
      { href: projectsHref, id: 'a', label: labels[locale] },
      { href: '/ailleurs', id: 'c', label: 'Ailleurs' },
      { href: '#contact', id: 'b', label: 'Contact' },
    ],
    journalLabel: getDictionary(locale).nav.journalLabel,
    locale,
    sections: sections as SectionsVisibility | null,
  })

const header = (locale: Locale, options?: ItemsOptions) => (
  <>
    <Header
      dictionary={getDictionary(locale)}
      items={itemsOf(locale, options)}
      locale={locale}
      settings={null}
    />
    <section id="projects" />
    <section id="contact" />
  </>
)

const mount = (locale: Locale, pathname: string, options?: ItemsOptions) => {
  usePathname.mockReturnValue(pathname)

  return render(header(locale, options))
}

const nav = (locale: Locale = 'fr') =>
  within(screen.getByRole('navigation', { name: getDictionary(locale).nav.primaryLabel }))

const link = (locale: Locale = 'fr') => nav(locale).getByRole('link', { name: labels[locale] })

beforeEach(() => {
  // jsdom lays nothing out: put #contact below the screen, #projects on it.
  vi.spyOn(Element.prototype, 'getBoundingClientRect').mockImplementation(function (this: Element) {
    return { top: this.id === 'contact' ? 5000 : 0 } as DOMRect
  })
})

afterEach(() => {
  cleanup()
  vi.restoreAllMocks()
})

describe('Header « projects » link', () => {
  it.each(['fr', 'en'] as const)('scrolls to the section on the %s home page', (locale) => {
    mount(locale, `/${locale}`)

    expect(link(locale).getAttribute('href')).toBe(`/${locale}#projects`)
    expect(link(locale).getAttribute('aria-current')).toBe('location')
  })

  it.each([
    ['fr', '/fr/projects'],
    ['fr', '/fr/projects/alpha'],
    ['en', '/en/projects'],
    ['en', '/en/projects/alpha'],
  ] as const)('leads to the %s page and is underlined on %s', (locale, pathname) => {
    mount(locale, pathname)

    expect(link(locale).getAttribute('href')).toBe(`/${locale}/projects`)
    expect(link(locale).getAttribute('aria-current')).toBe('page')
  })

  it.each([
    ['fr', '/fr/journal'],
    ['fr', '/fr/journal/trip'],
    ['en', '/en/journal'],
  ] as const)('leads to the %s page, not underlined, on %s', (locale, pathname) => {
    mount(locale, pathname)

    expect(link(locale).getAttribute('href')).toBe(`/${locale}/projects`)
    expect(link(locale).getAttribute('aria-current')).toBeNull()
  })

  it('applies to the CMS link whatever its case', () => {
    mount('fr', '/fr/journal', { projectsHref: '#Projects' })

    expect(link().getAttribute('href')).toBe('/fr/projects')
  })

  it('follows a client navigation', () => {
    const view = mount('fr', '/fr')

    usePathname.mockReturnValue('/fr/projects')
    view.rerender(header('fr'))

    expect(link().getAttribute('href')).toBe('/fr/projects')
    expect(link().getAttribute('aria-current')).toBe('page')
  })

  it('leaves the other section links on the home page', () => {
    mount('fr', '/fr/projects')

    expect(nav().getByRole('link', { name: 'Contact' }).getAttribute('href')).toBe('/fr#contact')
  })
})

describe('Header « journal » link', () => {
  const journal = () => nav().getByRole('link', { name: 'Journal' })

  it('comes right before the contact link', () => {
    mount('fr', '/fr')

    expect(
      nav()
        .getAllByRole('link')
        .map((item) => item.textContent),
    ).toStrictEqual([labels.fr, 'Ailleurs', 'Journal', 'Contact'])
  })

  it('scrolls to its section on the home page, underlined once it is there', () => {
    vi.mocked(Element.prototype.getBoundingClientRect).mockImplementation(function (this: Element) {
      return { top: this.id === 'contact' ? 5000 : this.id === 'projects' ? -900 : 0 } as DOMRect
    })
    usePathname.mockReturnValue('/fr')
    render(
      <>
        {header('fr')}
        <section id="journal" />
      </>,
    )

    expect(journal().getAttribute('href')).toBe('/fr#journal')
    expect(journal().getAttribute('aria-current')).toBe('location')
    expect(link().getAttribute('aria-current')).toBeNull()
  })

  it.each(['/fr/journal', '/fr/journal/trip'])('is the current page on %s', (pathname) => {
    mount('fr', pathname)

    expect(journal().getAttribute('href')).toBe('/fr/journal')
    expect(journal().getAttribute('aria-current')).toBe('page')
  })

  it('leads to the page from the home page while there is no entry to preview', () => {
    mount('fr', '/fr', { hasJournalEntries: false })

    expect(journal().getAttribute('href')).toBe('/fr/journal')
  })

  it('leads to the journal page from a project', () => {
    mount('fr', '/fr/projects/alpha')

    expect(journal().getAttribute('href')).toBe('/fr/journal')
    expect(journal().getAttribute('aria-current')).toBeNull()
  })
})

describe('Header « journal » link with a chosen home page order', () => {
  const texts = (homeOrder: HomeSectionKey[]) => {
    mount('fr', '/fr', { sections: { homeOrder } })

    return nav()
      .getAllByRole('link')
      .map((item) => item.textContent)
  }

  it('moves ahead of the links whose sections now follow the journal', () => {
    expect(texts(['journal', 'projects', 'contact'])).toStrictEqual([
      'Journal',
      labels.fr,
      'Ailleurs',
      'Contact',
    ])
  })

  // The menu keeps the order of the Navigation global.
  it('goes last when nothing linked follows it, the other links unmoved', () => {
    expect(texts(['contact', 'projects', 'journal'])).toStrictEqual([
      labels.fr,
      'Ailleurs',
      'Contact',
      'Journal',
    ])
  })
})

describe('IndexRail in the order of the page', () => {
  // What the layout hands it: the header's items, sorted.
  const rail = (homeOrder: HomeSectionKey[]) => {
    const sections: Partial<SectionsVisibility> = { homeOrder }

    render(
      <IndexRail
        dictionary={getDictionary('fr')}
        items={railItems(itemsOf('fr', { sections }), sections as SectionsVisibility)}
        locale="fr"
      />,
    )

    return within(
      screen.getByRole('navigation', { name: getDictionary('fr').nav.sectionIndexLabel }),
    )
      .getAllByRole('link')
      .map((item) => item.getAttribute('href'))
  }

  it('lists the dots as the sections come down the page', () => {
    expect(rail(['contact', 'journal', 'projects'])).toStrictEqual([
      '/fr#contact',
      '/fr#journal',
      '/fr#projects',
    ])
  })
})

describe('IndexRail', () => {
  const rail = (options?: ItemsOptions) => {
    render(
      <IndexRail dictionary={getDictionary('fr')} items={itemsOf('fr', options)} locale="fr" />,
    )

    return screen.getAllByRole('link').map((item) => item.getAttribute('href'))
  }

  it('lists the journal among the sections, in the same place as the header', () => {
    expect(rail()).toStrictEqual(['/fr#projects', '/fr#journal', '/fr#contact'])
  })

  it.each([
    ['it is turned off', { sections: { journal: false } }],
    ['it has no entry, so no section', { hasJournalEntries: false }],
  ])('leaves the journal out when %s', (_, options) => {
    expect(rail(options)).toStrictEqual(['/fr#projects', '/fr#contact'])
  })
})
