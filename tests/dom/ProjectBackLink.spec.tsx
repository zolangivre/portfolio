import { cleanup, render, screen } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

import ProjectDetailPage from '@/app/(frontend)/[locale]/projects/[slug]/page'
import type { Locale } from '@/lib/locale'
import type { Project } from '@/payload-types'

/**
 * « Back to projects » goes to the card on /projects: the card of a project
 * that isn't featured is no longer on the home page.
 */

const project = vi.hoisted(() => ({
  id: 1,
  shortDescription: 'En bref.',
  slug: 'alpha',
  technologies: [],
  title: 'Alpha',
}))

vi.mock('@/lib/queries', () => ({
  getAllProjects: vi.fn(async () => [project as unknown as Project]),
  getGlobalSettings: vi.fn(async () => null),
  getProject: vi.fn(async () => project),
  getRedirectDestination: vi.fn(async () => null),
  getSectionsVisibility: vi.fn(async () => null),
}))
vi.mock('next/navigation', () => ({
  notFound: vi.fn(),
  permanentRedirect: vi.fn(),
  usePathname: () => '/fr/projects/alpha',
  useRouter: () => ({ prefetch: vi.fn(), push: vi.fn() }),
}))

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
  vi.unstubAllGlobals()
})

describe('project page back link', () => {
  it.each([
    ['fr', '← Retour aux projets'],
    ['en', '← Back to projects'],
  ] as const)('goes to the card on the projects page in %s', async (locale: Locale, name) => {
    render(await ProjectDetailPage({ params: Promise.resolve({ locale, slug: 'alpha' }) }))

    expect(screen.getByRole('link', { name }).getAttribute('href')).toBe(
      `/${locale}/projects#project-alpha`,
    )
  })
})
