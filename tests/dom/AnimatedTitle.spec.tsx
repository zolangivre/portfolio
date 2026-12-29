import { act, cleanup, render } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

import { AnimatedTitle } from '@/components/ui/AnimatedTitle'

/**
 * The h1 always holds the whole title (plan 015), so its height never
 * changes while it is typed: the part not typed yet is there, transparent.
 */
const title = 'Un titre assez long'
const DELAY = 550
const SPEED = 55

beforeEach(() => {
  vi.useFakeTimers()
  vi.stubGlobal('matchMedia', (query: string) => ({
    addEventListener() {},
    matches: false,
    media: query,
    removeEventListener() {},
  }))
})

afterEach(() => {
  cleanup()
  vi.useRealTimers()
})

function read(container: HTMLElement) {
  const heading = container.querySelector('h1')!
  const visible = heading.querySelector('[aria-hidden="true"]')!

  return {
    heading,
    shown: visible.textContent,
    untyped: visible.querySelector('.animated-title-untyped')?.textContent ?? '',
  }
}

describe('AnimatedTitle', () => {
  it('labels the h1 with the title', () => {
    const { container } = render(<AnimatedTitle title={title} />)

    expect(read(container).heading.getAttribute('aria-label')).toBe(title)
  })

  it('shows the whole title at every step, the untyped part being the transparent one', () => {
    const { container } = render(<AnimatedTitle title={title} />)

    // Before the typing starts: nothing typed, everything reserved.
    expect(read(container).shown).toBe(title)
    expect(read(container).untyped).toBe(title)

    act(() => {
      vi.advanceTimersByTime(DELAY)
    })
    expect(read(container).shown).toBe(title)
    expect(read(container).untyped).toBe(title)

    for (let typed = 1; typed <= title.length; typed += 1) {
      act(() => {
        vi.advanceTimersByTime(SPEED)
      })

      const { shown, untyped } = read(container)

      expect(shown).toBe(title)
      expect(untyped).toBe(title.slice(typed))
    }
  })
})
