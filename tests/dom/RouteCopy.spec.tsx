import { cleanup, render, screen } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'

import { RouteCopyProvider } from '@/components/providers/RouteCopyProvider'
import { RouteError } from '@/components/ui/RouteError'
import { RouteNotFound } from '@/components/ui/RouteNotFound'
import { getDictionary } from '@/lib/i18n/dictionary'

// The error and not-found boundaries get no locale: the layout hands them the
// copy of the page's locale through RouteCopyProvider (plan 014, I18N-1). The
// URL is deliberately unrelated to the copy, to prove the context is the source.
vi.mock('next/navigation', () => ({ useParams: () => ({ locale: 'en' }) }))
vi.mock('@sentry/nextjs', () => ({ captureException: vi.fn() }))
vi.mock('@/components/ui/background/PlaygroundBackground', () => ({
  PlaygroundBackground: () => null,
}))

const copy = {
  notFound: {
    back: 'Voir tout',
    description: 'Description introuvable de test.',
    home: 'Aller à l’accueil de test',
    hint: 'Indice de test.',
    title: 'Titre introuvable de test',
  },
  routeError: {
    description: 'Description d’erreur de test.',
    retry: 'Relancer le test',
    title: 'Titre d’erreur de test',
  },
}

afterEach(cleanup)

describe('RouteError', () => {
  it('shows the title, description and retry label of the provider', () => {
    vi.spyOn(console, 'error').mockImplementation(() => {})
    const reset = vi.fn()

    render(
      <RouteCopyProvider notFound={copy.notFound} routeError={copy.routeError}>
        <RouteError error={new Error('boom')} reset={reset} />
      </RouteCopyProvider>,
    )

    expect(screen.getByRole('heading', { level: 1, name: copy.routeError.title })).toBeDefined()
    expect(screen.getByText(copy.routeError.description)).toBeDefined()
    expect(screen.getByRole('button', { name: copy.routeError.retry })).toBeDefined()
  })

  it('shows the French dictionary copy as is', () => {
    vi.spyOn(console, 'error').mockImplementation(() => {})
    const { notFound, routeError } = getDictionary('fr')

    render(
      <RouteCopyProvider notFound={notFound} routeError={routeError}>
        <RouteError error={new Error('boom')} reset={vi.fn()} />
      </RouteCopyProvider>,
    )

    expect(screen.getByRole('heading', { level: 1, name: routeError.title })).toBeDefined()
    expect(screen.getByRole('button', { name: routeError.retry })).toBeDefined()
  })
})

describe('RouteNotFound', () => {
  it('shows the title, description, hint and link labels of the provider', () => {
    render(
      <RouteCopyProvider notFound={copy.notFound} routeError={copy.routeError}>
        <RouteNotFound />
      </RouteCopyProvider>,
    )

    expect(screen.getByRole('heading', { level: 1, name: copy.notFound.title })).toBeDefined()
    expect(screen.getByText(copy.notFound.description)).toBeDefined()
    expect(screen.getByText(copy.notFound.hint)).toBeDefined()
    expect(screen.getByRole('link', { name: copy.notFound.home }).getAttribute('href')).toBe('/en')
    expect(screen.getByRole('link', { name: copy.notFound.back }).getAttribute('href')).toBe(
      '/en#projects',
    )
  })
})
