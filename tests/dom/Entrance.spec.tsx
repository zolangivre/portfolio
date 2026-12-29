import { cleanup, render } from '@testing-library/react'
import { renderToStaticMarkup } from 'react-dom/server'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

/**
 * The entrance of a detail page's header (plan 034) is CSS; all this component
 * does is mark the pages the visitor comes back to, where nothing enters.
 */
let Entrance: typeof import('@/components/ui/Entrance').Entrance
let memory: typeof import('@/lib/navigationMemory')

beforeEach(async () => {
  vi.resetModules()
  memory = await import('@/lib/navigationMemory')
  Entrance = (await import('@/components/ui/Entrance')).Entrance
})

afterEach(cleanup)

const element = (as: 'div' | 'span') => (
  <Entrance as={as} className="rise">
    Contenu
  </Entrance>
)

describe('Entrance', () => {
  it.each(['div', 'span'] as const)('renders a %s, visible in the server HTML', (as) => {
    expect(renderToStaticMarkup(element(as))).toBe(`<${as} class="rise">Contenu</${as}>`)
  })

  it('adds no mark on a page reached by a link', () => {
    memory.startAt('/fr/journal')
    const { container } = render(element('div'))

    expect(container.firstElementChild!.hasAttribute('data-returning')).toBe(false)
  })

  it('marks a page the visitor comes back to, for as long as it stays', () => {
    memory.startAt('/fr/journal')
    memory.noteHistoryMove('/fr/journal/first')
    const { container, rerender } = render(element('div'))

    memory.arrive('/fr/journal/first')
    rerender(element('div'))

    expect(container.firstElementChild!.hasAttribute('data-returning')).toBe(true)
  })
})
