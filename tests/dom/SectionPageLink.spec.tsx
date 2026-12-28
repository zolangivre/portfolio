import { cleanup, createEvent, fireEvent, render, screen } from '@testing-library/react'
import type Link from 'next/link'
import type { ComponentProps } from 'react'
import { afterEach, describe, expect, it, vi } from 'vitest'

import { SectionPageLink } from '@/components/layout/SectionPageLink'

/**
 * A header link that scrolls to its section on the home page, and leads to
 * the section's own page from anywhere else.
 */

const usePathname = vi.hoisted(() => vi.fn<() => string>())

vi.mock('next/navigation', () => ({ usePathname }))

// Next's own handling of the click isn't under test, only the types it gets.
const types = vi.hoisted(() => vi.fn<(types: string[] | undefined) => void>())

vi.mock('next/link', () => ({
  default: ({ transitionTypes, ...props }: ComponentProps<typeof Link>) => {
    types(transitionTypes)

    return <a {...(props as ComponentProps<'a'>)} />
  },
  useLinkStatus: () => ({ pending: false }),
}))

const mount = (locale: 'fr' | 'en', pathname: string) => {
  usePathname.mockReturnValue(pathname)

  return render(
    <SectionPageLink
      homeHref={`/${locale}`}
      pageHref={`/${locale}/projects`}
      pages={[`/${locale}/projects`, `/${locale}/journal`]}
      sectionHref={`/${locale}#projects`}
    >
      Mes travaux
    </SectionPageLink>,
  )
}

const href = () => screen.getByRole('link', { name: 'Mes travaux' }).getAttribute('href')

afterEach(() => {
  cleanup()
  vi.unstubAllGlobals()
  vi.restoreAllMocks()
})

describe('SectionPageLink', () => {
  it.each(['fr', 'en'] as const)('leads to the section on the %s home page', (locale) => {
    mount(locale, `/${locale}`)

    expect(href()).toBe(`/${locale}#projects`)
  })

  it.each([
    ['fr', '/fr/projects'],
    ['fr', '/fr/projects/alpha'],
    ['fr', '/fr/journal'],
    ['fr', '/fr/journal/trip'],
    ['en', '/en/projects'],
    ['en', '/en/journal'],
  ] as const)('leads to the page in %s from %s', (locale, pathname) => {
    mount(locale, pathname)

    expect(href()).toBe(`/${locale}/projects`)
  })

  // The menu reads Projects, Journal: Projects is on the left, so behind.
  it.each([
    ['/fr/journal', ['section-back']],
    ['/fr/journal/trip', ['section-back']],
    ['/fr/projects/alpha', ['page-back']],
    ['/fr', undefined],
  ])('from %s, slides %o', (pathname, expected) => {
    mount('fr', pathname)

    expect(types).toHaveBeenLastCalledWith(expected)
  })

  describe('on its own page', () => {
    const click = (init?: MouseEventInit) => {
      const scrollTo = vi.fn()
      const link = screen.getByRole('link')
      const event = createEvent.click(link, init)

      vi.stubGlobal('scrollTo', scrollTo)
      vi.stubGlobal('matchMedia', () => ({ matches: false }))
      fireEvent(link, event)

      return { prevented: event.defaultPrevented, scrollTo }
    }

    it('goes back up to the top', () => {
      mount('fr', '/fr/projects')
      const { prevented, scrollTo } = click()

      expect(prevented).toBe(true)
      expect(scrollTo).toHaveBeenCalledWith({ behavior: 'smooth', top: 0 })
    })

    it('still opens a new tab with Cmd', () => {
      mount('fr', '/fr/projects')
      const { prevented, scrollTo } = click({ metaKey: true })

      expect(prevented).toBe(false)
      expect(scrollTo).not.toHaveBeenCalled()
    })
  })
})
