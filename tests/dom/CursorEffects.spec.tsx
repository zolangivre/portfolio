import { cleanup, fireEvent, render } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

import { CursorEffects } from '@/components/ui/CursorEffects'

/**
 * The cursor picked in « Réglages généraux → Thème ». `none` keeps the system
 * cursor: nothing is drawn and `<html>` never gets `has-custom-cursor`, the
 * class that hides it. Every test runs as a computer with a mouse and no
 * reduced motion, the only setting in which a custom cursor turns itself on.
 */

const html = document.documentElement
const hidesSystemCursor = () => html.classList.contains('has-custom-cursor')

beforeEach(() => {
  vi.stubGlobal('matchMedia', (query: string) => ({ matches: query === '(pointer: fine)' }))
})

afterEach(() => {
  cleanup()
  vi.unstubAllGlobals()
  html.classList.remove('has-custom-cursor')
})

describe('CursorEffects', () => {
  it('none: draws no dot, ring or trail, and keeps the system cursor', () => {
    const { container } = render(<CursorEffects effect="none" />)

    fireEvent.pointerMove(window, { clientX: 40, clientY: 40 })

    expect(container.innerHTML).toBe('')
    expect(hidesSystemCursor()).toBe(false)
  })

  it('none: gives the system cursor back when it replaces another effect', () => {
    const { container, rerender } = render(<CursorEffects effect="trail" />)

    expect(hidesSystemCursor()).toBe(true)

    rerender(<CursorEffects effect="none" />)

    expect(container.innerHTML).toBe('')
    expect(hidesSystemCursor()).toBe(false)
  })

  it.each(['ring', null, undefined] as const)('%s: the dot and its ring', (effect) => {
    const { container } = render(<CursorEffects effect={effect} />)

    expect(container.querySelectorAll('.cursor-dot')).toHaveLength(1)
    expect(container.querySelectorAll('.cursor-ring')).toHaveLength(1)
    expect(container.querySelector('.cursor-trail')).toBeNull()
    expect(hidesSystemCursor()).toBe(true)
  })

  it('trail: the fading dots, without the ring', () => {
    const { container } = render(<CursorEffects effect="trail" />)

    expect(container.querySelectorAll('.cursor-trail > .cursor-trail-dot')).toHaveLength(14)
    expect(container.querySelector('.cursor-ring')).toBeNull()
    expect(container.querySelector('.cursor-dot')).toBeNull()
    expect(hidesSystemCursor()).toBe(true)
  })
})
