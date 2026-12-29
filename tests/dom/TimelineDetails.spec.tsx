import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import { renderToString } from 'react-dom/server'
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

// What the body's scrollHeight reports: 300 overflows the 100px fold, 100 doesn't.
let bodyScrollHeight = 300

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
      return this.classList.contains('timeline-details-body') ? bodyScrollHeight : 0
    },
  })
}

type FoldHint = 'all' | 'narrow' | 'none'

const details = (foldHint: FoldHint) => (
  <TimelineDetails foldHint={foldHint} hideLabel="Masquer" showLabel="Voir le détail">
    <div className="rich-text">
      <p data-block="first">Résumé visible</p>
      <p data-block="second">Suite cachée</p>
      <p data-block="third">Fin cachée</p>
    </div>
  </TimelineDetails>
)

const mount = (foldHint: FoldHint = 'none') => render(details(foldHint))

const block = (text: string) => screen.getByText(text)

describe('TimelineDetails fold', () => {
  beforeEach(() => {
    bodyScrollHeight = 300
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

  // What the CSS keys the fade on: it has to move on the click, both ways.
  it('says in data-expanded whether the button has it open', () => {
    const { container } = mount()
    const expanded = () =>
      container.querySelector('.timeline-details')?.getAttribute('data-expanded')

    expect(expanded()).toBe('false')

    fireEvent.click(screen.getByRole('button', { name: 'Voir le détail' }))
    expect(expanded()).toBe('true')

    fireEvent.click(screen.getByRole('button', { name: 'Masquer' }))
    expect(expanded()).toBe('false')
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

describe('TimelineDetails first render', () => {
  beforeEach(() => {
    bodyScrollHeight = 300
    mockLayout()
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

  it.each(['none', 'narrow', 'all'] as const)(
    'server-renders data-foldable as the hint (%s), before any measure',
    (hint) => {
      const html = renderToString(details(hint))
      const host = document.createElement('div')

      host.innerHTML = html

      expect(host.querySelector('.timeline-details')?.getAttribute('data-foldable')).toBe(hint)
    },
  )

  it('server-renders data-expanded as false, so that the first paint already fades', () => {
    const host = document.createElement('div')

    host.innerHTML = renderToString(details('all'))

    expect(host.querySelector('.timeline-details')?.getAttribute('data-expanded')).toBe('false')
  })

  it('replaces the hint with true once the measure finds text past the fold', () => {
    const { container } = mount('none')

    expect(container.querySelector('.timeline-details')?.getAttribute('data-foldable')).toBe('true')
  })

  it('replaces the hint with false once the measure finds nothing past the fold', () => {
    bodyScrollHeight = 100
    const { container } = mount('all')

    expect(container.querySelector('.timeline-details')?.getAttribute('data-foldable')).toBe(
      'false',
    )
  })
})

/**
 * Plan 026: the fold is the end of the first block, however short, capped at
 * 140px. data-cut says whether that block is cut by the cap (the only case
 * with something to fade).
 */
describe('TimelineDetails fold height and cut', () => {
  const original = { ...layout }

  // Same three blocks, with the first one `height` px tall.
  const openWith = (height: number) => {
    layout.first = { height, top: 0 }
    layout.second = { height: 100, top: height }
    layout.third = { height: 100, top: height + 100 }
  }

  beforeEach(() => {
    bodyScrollHeight = 600
    mockLayout()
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
      matches: query.includes('prefers-reduced-motion'),
      media: query,
      removeEventListener() {},
    }))
  })

  afterEach(() => {
    cleanup()
    vi.unstubAllGlobals()
    Object.assign(layout, original)
    for (const property of ['offsetTop', 'offsetHeight', 'scrollHeight']) {
      delete (HTMLElement.prototype as unknown as Record<string, unknown>)[property]
    }
  })

  const foldHeight = (container: HTMLElement) =>
    container
      .querySelector<HTMLElement>('.timeline-details-body')!
      .style.getPropertyValue('--fold-height')
  const cut = (container: HTMLElement) =>
    container.querySelector('.timeline-details')?.getAttribute('data-cut')

  it.each([
    [31, '31px', 'false'],
    [100, '100px', 'false'],
    [140, '140px', 'false'],
    [141, '140px', 'true'],
    [200, '140px', 'true'],
  ])('folds a %ipx first block at %s with data-cut="%s"', (height, fold, expected) => {
    openWith(height)
    const { container } = mount()

    expect(foldHeight(container)).toBe(fold)
    expect(cut(container)).toBe(expected)
  })

  it('takes the block right under a one-line opener out of reach', () => {
    openWith(31)
    mount()

    expect(block('Résumé visible').hasAttribute('inert')).toBe(false)
    expect(block('Suite cachée').hasAttribute('inert')).toBe(true)
  })

  // What Payload renders for an empty paragraph: a line tall, with no text.
  it('folds under the first block with text, not under a blank line above it', () => {
    layout.first = { height: 31, top: 0 }
    layout.second = { height: 62, top: 31 }
    layout.third = { height: 300, top: 93 }
    const { container } = render(
      <TimelineDetails foldHint="none" hideLabel="Masquer" showLabel="Voir le détail">
        <div className="rich-text">
          <p data-block="first">
            <br />
          </p>
          <p data-block="second">Résumé visible</p>
          <p data-block="third">Suite cachée</p>
        </div>
      </TimelineDetails>,
    )

    expect(foldHeight(container)).toBe('93px')
    expect(cut(container)).toBe('false')
    expect(block('Résumé visible').hasAttribute('inert')).toBe(false)
    expect(block('Suite cachée').hasAttribute('inert')).toBe(true)
  })

  it('falls back to 80px when there is no first block to measure', () => {
    const { container } = render(
      <TimelineDetails foldHint="none" hideLabel="Masquer" showLabel="Voir le détail">
        <div className="rich-text" />
      </TimelineDetails>,
    )

    expect(foldHeight(container)).toBe('80px')
  })

  it('server-renders data-cut as true, so that the first paint does not change', () => {
    const host = document.createElement('div')

    host.innerHTML = renderToString(details('all'))

    expect(host.querySelector('.timeline-details')?.getAttribute('data-cut')).toBe('true')
  })
})
