import { cleanup, render, screen, within } from '@testing-library/react'
import type { ReactNode } from 'react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

import { Header } from '@/components/layout/Header'
import { getDictionary } from '@/lib/i18n/dictionary'
import type { Locale } from '@/lib/locale'
import type { Navigation } from '@/payload-types'

/**
 * The header has one « projects » link, written in the admin: the section on
 * the home page, the /projects page from everywhere else.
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

const header = (locale: Locale, projectsHref = '#projects') => (
  <>
    <Header
      dictionary={getDictionary(locale)}
      locale={locale}
      navigation={
        {
          items: [
            { href: projectsHref, id: 'a', label: labels[locale] },
            { href: '#contact', id: 'b', label: 'Contact' },
          ],
        } as Navigation
      }
      sections={null}
      settings={null}
    />
    <section id="projects" />
    <section id="contact" />
  </>
)

const mount = (locale: Locale, pathname: string, projectsHref?: string) => {
  usePathname.mockReturnValue(pathname)

  return render(header(locale, projectsHref))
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
    mount('fr', '/fr/journal', '#Projects')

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
