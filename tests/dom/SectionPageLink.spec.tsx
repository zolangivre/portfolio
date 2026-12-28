import { cleanup, render, screen } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'

import { SectionPageLink } from '@/components/layout/SectionPageLink'

/**
 * A header link that scrolls to its section on the home page, and leads to
 * the section's own page from anywhere else.
 */

const usePathname = vi.hoisted(() => vi.fn<() => string>())

vi.mock('next/navigation', () => ({ usePathname }))

const mount = (locale: 'fr' | 'en', pathname: string) => {
  usePathname.mockReturnValue(pathname)

  return render(
    <SectionPageLink
      homeHref={`/${locale}`}
      pageHref={`/${locale}/projects`}
      sectionHref={`/${locale}#projects`}
    >
      Mes travaux
    </SectionPageLink>,
  )
}

const href = () => screen.getByRole('link', { name: 'Mes travaux' }).getAttribute('href')

afterEach(cleanup)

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
})
