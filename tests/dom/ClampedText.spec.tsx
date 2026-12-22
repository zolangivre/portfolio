import { act, cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

import { ClampedText } from '@/components/ui/ClampedText'

/**
 * jsdom has no layout, so the paragraph's geometry is declared: 28px lines,
 * six of them (168px) while it is cut, its whole text otherwise. A height
 * written in `style` wins over both, as it would in a browser.
 */
const LINE_PX = 28
const FOLDED_PX = 6 * LINE_PX
const LONG_PX = 15 * LINE_PX
const SHORT_PX = 3 * LINE_PX

// The whole text's height: what scrollHeight reports, cut or not.
let textHeight = LONG_PX
let reduceMotion = false
const resizeListeners = new Set<() => void>()

const inlineHeight = (style: string | null) => {
  const match = /(?:^|;)\s*height:\s*([\d.]+)px/.exec(style ?? '')

  return match ? Number(match[1]) : null
}

/**
 * The cut follows the element's real state, data-folded: measured while it is
 * open or still moving, the text overflows nothing. (The class is only the
 * fallback for a paragraph that carries no data-folded.)
 */
const isCut = (element: HTMLElement) =>
  element.dataset.folded === undefined
    ? element.classList.contains('line-clamp-6')
    : element.dataset.folded === 'true'

const boxHeight = (element: HTMLElement) => {
  if (element.tagName !== 'P') {
    return 0
  }

  return element.style.height
    ? parseFloat(element.style.height)
    : isCut(element)
      ? Math.min(textHeight, FOLDED_PX)
      : textHeight
}

function mockLayout() {
  for (const property of ['clientHeight', 'offsetHeight']) {
    Object.defineProperty(HTMLElement.prototype, property, {
      configurable: true,
      get(this: HTMLElement) {
        return boxHeight(this)
      },
    })
  }
  Object.defineProperty(HTMLElement.prototype, 'scrollHeight', {
    configurable: true,
    get(this: HTMLElement) {
      return this.tagName === 'P' ? textHeight : 0
    },
  })
}

/** What the browser does while the paragraph changes size. */
const resize = () => act(() => resizeListeners.forEach((listener) => listener()))

const mount = () => {
  const { container } = render(
    <ClampedText lessLabel="Réduire" moreLabel="Lire la suite">
      Un long témoignage.
    </ClampedText>,
  )
  const text = container.querySelector('p')!

  text.style.lineHeight = `${LINE_PX}px`

  return text
}

const more = () => screen.getByRole('button', { name: 'Lire la suite' })
const less = () => screen.getByRole('button', { name: 'Réduire' })

/**
 * A spring started mid-way may already have moved a few pixels when the click
 * returns; a jump to either end is further than this from any `midway` frame.
 */
const STEP_PX = 30

/** Waits for a frame well between the six lines and the whole text. */
const midway = (text: HTMLElement) =>
  waitFor(
    () => {
      const height = inlineHeight(text.getAttribute('style'))

      expect(height).toBeGreaterThan(FOLDED_PX + 40)
      expect(height).toBeLessThan(LONG_PX - 40)
    },
    { interval: 5, timeout: 3000 },
  )

/** Waits for the spring to be over: the inline height is gone. */
const atRest = (text: HTMLElement) =>
  waitFor(() => expect(text.style.height).toBe(''), { timeout: 3000 })

describe('ClampedText', () => {
  beforeEach(() => {
    textHeight = LONG_PX
    reduceMotion = false
    resizeListeners.clear()
    mockLayout()
    vi.stubGlobal(
      'ResizeObserver',
      class {
        constructor(private listener: () => void) {}
        disconnect() {
          resizeListeners.delete(this.listener)
        }
        observe() {
          resizeListeners.add(this.listener)
        }
        unobserve() {}
      },
    )
    vi.stubGlobal('matchMedia', (query: string) => ({
      addEventListener() {},
      matches: reduceMotion && query.includes('prefers-reduced-motion'),
      media: query,
      removeEventListener() {},
    }))
  })

  afterEach(() => {
    cleanup()
    vi.unstubAllGlobals()
    for (const property of ['clientHeight', 'offsetHeight', 'scrollHeight']) {
      delete (HTMLElement.prototype as unknown as Record<string, unknown>)[property]
    }
  })

  it('has no button when the text fits in six lines', () => {
    textHeight = SHORT_PX
    mount()
    resize()

    expect(screen.queryByRole('button')).toBeNull()
  })

  it('switches at once both ways under reduced motion, leaving no inline height', () => {
    reduceMotion = true
    const text = mount()

    expect(text.dataset.folded).toBe('true')
    expect(more().getAttribute('aria-expanded')).toBe('false')

    fireEvent.click(more())

    expect(text.dataset.folded).toBe('false')
    expect(less().getAttribute('aria-expanded')).toBe('true')
    expect(text.style.height).toBe('')

    resize()
    fireEvent.click(less())

    expect(text.dataset.folded).toBe('true')
    expect(more().getAttribute('aria-expanded')).toBe('false')
    expect(text.style.height).toBe('')
  })

  it('grows from the six lines to the whole text', async () => {
    const text = mount()

    fireEvent.click(more())

    expect(less().getAttribute('aria-expanded')).toBe('true')
    expect(text.dataset.folded).toBe('false')
    // Starts where it was: no jump to the whole text.
    expect(inlineHeight(text.getAttribute('style'))! - FOLDED_PX).toBeLessThan(STEP_PX)

    await midway(text)
    await atRest(text)

    expect(text.dataset.folded).toBe('false')
    expect(less()).toBeTruthy()
  })

  it('keeps the button and the text uncut until it has closed', async () => {
    const text = mount()

    fireEvent.click(more())
    await atRest(text)

    // The last height written before the inline style is cleared.
    const written: (number | null)[] = []
    const observer = new MutationObserver((records) => {
      for (const record of records) written.push(inlineHeight(record.oldValue))
    })
    observer.observe(text, { attributeFilter: ['style'], attributeOldValue: true })

    fireEvent.click(less())
    resize()

    expect(more().getAttribute('aria-expanded')).toBe('false')
    expect(text.dataset.folded).toBe('false')
    expect(LONG_PX - inlineHeight(text.getAttribute('style'))!).toBeLessThan(STEP_PX)

    await midway(text)
    resize()

    expect(more()).toBeTruthy()
    expect(text.dataset.folded).toBe('false')

    await waitFor(() => expect(text.dataset.folded).toBe('true'), { timeout: 3000 })
    observer.disconnect()

    expect(text.style.height).toBe('')
    // Cut again at the height it had arrived at: nothing moves.
    expect(written.filter((height) => height !== null).at(-1)).toBeCloseTo(FOLDED_PX, 0)
    expect(more()).toBeTruthy()
  })

  it('turns back from the height of the moment when closed mid-way', async () => {
    const text = mount()

    fireEvent.click(more())
    expect(text.dataset.folded).toBe('false')
    await midway(text)

    const height = inlineHeight(text.getAttribute('style'))!
    fireEvent.click(less())

    expect(Math.abs(inlineHeight(text.getAttribute('style'))! - height)).toBeLessThan(STEP_PX)
    expect(text.dataset.folded).toBe('false')

    await waitFor(() => expect(text.dataset.folded).toBe('true'), { timeout: 3000 })

    expect(text.style.height).toBe('')
    expect(more().getAttribute('aria-expanded')).toBe('false')
  })

  it('turns back from the height of the moment when reopened mid-way', async () => {
    const text = mount()

    fireEvent.click(more())
    expect(text.dataset.folded).toBe('false')
    await atRest(text)
    fireEvent.click(less())
    await midway(text)

    const height = inlineHeight(text.getAttribute('style'))!
    fireEvent.click(more())

    expect(Math.abs(inlineHeight(text.getAttribute('style'))! - height)).toBeLessThan(STEP_PX)

    await atRest(text)

    // The abandoned closing must not cut the text once it is open again.
    expect(text.dataset.folded).toBe('false')
    expect(less().getAttribute('aria-expanded')).toBe('true')
  })
})
