import { cleanup, render, screen } from '@testing-library/react'
import type { ReactNode } from 'react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

import { ExperienceSection } from '@/components/sections/ExperienceSection'
import { getDictionary } from '@/lib/i18n/dictionary'
import { textToLexicalParagraphs } from '@/lib/richText'
import type { Experience } from '@/payload-types'

/**
 * Where the products sit in a timeline entry (plan 026): between the location
 * and the description, outside the fold, so that no click is needed.
 */

// Scroll-driven decoration, not under test.
vi.mock('@/components/ui/Reveal', () => ({
  Reveal: ({ children }: { children: ReactNode }) => <>{children}</>,
}))
vi.mock('@/components/ui/TimelineRail', () => ({ TimelineRail: () => null }))

const experience = {
  company: { id: 1, name: 'Entreprise test' },
  createdAt: '2026-01-01T00:00:00.000Z',
  description: textToLexicalParagraphs('Texte du détail.'),
  id: 1,
  location: 'Rotterdam',
  position: 'Stagiaire',
  products: [{ id: 'mesh', name: 'Mesh', summary: 'Plateforme B2B' }],
  startDate: '2026-01-01T00:00:00.000Z',
  updatedAt: '2026-01-01T00:00:00.000Z',
} as unknown as Experience

const isBefore = (first: Node, second: Node) =>
  Boolean(first.compareDocumentPosition(second) & Node.DOCUMENT_POSITION_FOLLOWING)

describe('ExperienceSection products', () => {
  beforeEach(() => {
    vi.stubGlobal(
      'ResizeObserver',
      class {
        disconnect() {}
        observe() {}
        unobserve() {}
      },
    )
    vi.stubGlobal('matchMedia', (query: string) => ({
      addEventListener() {},
      matches: false,
      media: query,
      removeEventListener() {},
    }))
  })

  afterEach(() => {
    cleanup()
    vi.unstubAllGlobals()
  })

  it('lists them after the location and before the description, outside the fold', () => {
    const dictionary = getDictionary('fr')

    render(
      <ExperienceSection
        content={{
          description: textToLexicalParagraphs('Description'),
          eyebrow: 'Parcours',
          title: 'Expérience',
        }}
        dictionary={dictionary}
        experiences={[experience]}
        locale="fr"
      />,
    )

    const list = screen.getByRole('list', { name: 'Produits sur lesquels j’ai travaillé' })
    const description = screen.getByText('Texte du détail.')

    expect(isBefore(screen.getByText('Rotterdam'), list)).toBe(true)
    expect(isBefore(list, description)).toBe(true)
    // The folding body is what the toggle controls: the list is not in it.
    const body = document.getElementById(
      screen
        .getByRole('button', { hidden: true, name: dictionary.experience.showDetailsLabel })
        .getAttribute('aria-controls')!,
    )!

    expect(body.contains(description)).toBe(true)
    expect(body.contains(list)).toBe(false)
  })
})
