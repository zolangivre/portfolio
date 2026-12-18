import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

import { TimelineDetails } from '@/components/ui/TimelineDetails'

/**
 * jsdom has no layout, so the geometry is declared on the elements: the
 * three blocks stack 100px each (0-100, 100-200, 200-300), the first being
 * the summary. The fold lands under it, at 100px.
 */
const layout: Record<string, { height: number; top: number }> = {
  first: { height: 100, top: 0 },
  second: { height: 100, top: 100 },
  third: { height: 100, top: 200 },
}

const geometry = (element: HTMLElement) => layout[element.dataset.block ?? '']

function mockLayout() {
  Object.defineProperty(HTMLElement.prototype, 'offsetTop', {
    configurable: true,
    get(this: HTMLElement) {
      return geometry(this)?.top ?? 0
    },
  })
  Object.defineProperty(HTMLElement.prototype, 'offsetHeight', {
    configurable: true,
    get(this: HTMLElement) {
      return geometry(this)?.height ?? 0
    },
  })
  Object.defineProperty(HTMLElement.prototype, 'scrollHeight', {
    configurable: true,
    get(this: HTMLElement) {
      return this.classList.contains('timeline-details-body') ? 300 : 0
    },
  })
}

const mount = () =>
  render(
    <TimelineDetails hideLabel="Masquer" showLabel="Voir le détail">
      <div className="rich-text">
        <p data-block="first">Résumé visible</p>
        <p data-block="second">Suite cachée</p>
        <p data-block="third">Fin cachée</p>
      </div>
    </TimelineDetails>,
  )

const block = (text: string) => screen.getByText(text)

describe('TimelineDetails fold', () => {
  beforeEach(() => {
    mockLayout()
    vi.stubGlobal(
      'ResizeObserver',
      class {
        disconnect() {}
        observe() {}
        unobserve() {}
      },
    )
    // Reduced motion: the toggle switches at once, no animation to wait for.
    vi.stubGlobal('matchMedia', (query: string) => ({
      addEventListener() {},
      matches: query.includes('prefers-reduced-motion'),
      media: query,
      removeEventListener() {},
    }))
  })

  afterEach(() => {
    cleanup()
    vi.unstubAllGlobals()
    for (const property of ['offsetTop', 'offsetHeight', 'scrollHeight']) {
      delete (HTMLElement.prototype as unknown as Record<string, unknown>)[property]
    }
  })

  it('makes the blocks entirely below the fold inert, and keeps the summary live', () => {
    mount()

    expect(block('Résumé visible').hasAttribute('inert')).toBe(false)
    expect(block('Suite cachée').hasAttribute('inert')).toBe(true)
    expect(block('Fin cachée').hasAttribute('inert')).toBe(true)
  })

  it('removes inert when the toggle opens the description', () => {
    mount()

    fireEvent.click(screen.getByRole('button', { name: 'Voir le détail' }))

    expect(block('Suite cachée').hasAttribute('inert')).toBe(false)
    expect(block('Fin cachée').hasAttribute('inert')).toBe(false)
  })

  it('puts inert back once it is folded again', () => {
    mount()

    fireEvent.click(screen.getByRole('button', { name: 'Voir le détail' }))
    fireEvent.click(screen.getByRole('button', { name: 'Masquer' }))

    expect(block('Résumé visible').hasAttribute('inert')).toBe(false)
    expect(block('Suite cachée').hasAttribute('inert')).toBe(true)
    expect(block('Fin cachée').hasAttribute('inert')).toBe(true)
  })
})
