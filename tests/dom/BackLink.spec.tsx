import { cleanup, render, screen } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

import { getDictionary } from '@/lib/i18n/dictionary'

/** The back link leads to where the visitor came from, and says so. */

const usePathname = vi.hoisted(() => vi.fn<() => string>())

vi.mock('next/navigation', () => ({ usePathname }))

let BackLink: typeof import('@/components/ui/BackLink').BackLink
let memory: typeof import('@/lib/navigationMemory')

beforeEach(async () => {
  vi.resetModules()
  memory = await import('@/lib/navigationMemory')
  BackLink = (await import('@/components/ui/BackLink')).BackLink
})

afterEach(cleanup)

const mount = (locale: 'en' | 'fr', { onList = false } = {}) => {
  const { nav, projects } = getDictionary(locale)

  usePathname.mockReturnValue(`/${locale}/projects${onList ? '' : '/alpha'}`)
  render(
    <BackLink
      cardId={onList ? undefined : 'project-alpha'}
      home={{ href: `/${locale}#projects`, label: nav.backHomeLabel }}
      list={
        onList
          ? undefined
          : { href: `/${locale}/projects#project-alpha`, label: projects.backLabel }
      }
    />,
  )

  const link = screen.getByRole('link')

  return [link.textContent, link.getAttribute('href')]
}

describe('BackLink', () => {
  it.each([
    ['fr', '← Retour à l’accueil'],
    ['en', '← Back to home'],
  ] as const)('goes home for a visitor from the %s home page', (locale, label) => {
    memory.startAt(`/${locale}`)

    expect(mount(locale)).toStrictEqual([label, `/${locale}#projects`])
  })

  it.each([
    ['fr', '← Retour aux projets'],
    ['en', '← Back to projects'],
  ] as const)('goes to the card in the %s list for one from the list', (locale, label) => {
    memory.startAt(`/${locale}/projects`)

    expect(mount(locale)).toStrictEqual([label, `/${locale}/projects#project-alpha`])
  })

  it('goes to the list for a page opened directly, as in the served HTML', () => {
    expect(mount('fr')).toStrictEqual(['← Retour aux projets', '/fr/projects#project-alpha'])
  })

  it('goes home from the list itself', () => {
    memory.startAt('/fr/projects/alpha')

    expect(mount('fr', { onList: true })).toStrictEqual(['← Retour à l’accueil', '/fr#projects'])
  })
})
