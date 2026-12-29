import { act, cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it } from 'vitest'

import { MobileNavToggle } from '@/components/layout/MobileNavToggle'
import { getDictionary } from '@/lib/i18n/dictionary'

const { closeMenuLabel, openMenuLabel } = getDictionary('fr').nav

const mount = () =>
  render(
    <MobileNavToggle closeLabel={closeMenuLabel} openLabel={openMenuLabel}>
      <a href="#projects">Projets</a>
      <a href="#contact">Contact</a>
      <button type="button">Thème sombre</button>
    </MobileNavToggle>,
  )

const toggle = () => screen.getByRole('button', { name: /menu$/ })
const firstLink = () => screen.getByRole('link', { name: 'Projets' })
const lastControl = () => screen.getByRole('button', { name: 'Thème sombre' })

const open = () => fireEvent.click(screen.getByRole('button', { name: openMenuLabel }))

const press = (key: string, shiftKey = false) =>
  fireEvent.keyDown(document.activeElement ?? document.body, { key, shiftKey })

const resizeTo = (width: number) =>
  act(() => {
    window.innerWidth = width
    window.dispatchEvent(new Event('resize'))
  })

const initialWidth = window.innerWidth

beforeEach(() => {
  window.innerWidth = 400
})

afterEach(() => {
  cleanup()
  window.innerWidth = initialWidth
})

describe('MobileNavToggle', () => {
  it('opens: says so, moves focus to the first link and locks the page', () => {
    mount()
    expect(toggle().getAttribute('aria-expanded')).toBe('false')
    expect(document.body.style.overflow).toBe('')

    open()

    const button = screen.getByRole('button', { name: closeMenuLabel })

    expect(button.getAttribute('aria-expanded')).toBe('true')
    expect(document.activeElement).toBe(firstLink())
    expect(document.body.style.overflow).toBe('hidden')
  })

  it('wraps Tab from the last control back to the toggle', () => {
    mount()
    open()
    lastControl().focus()

    press('Tab')

    expect(document.activeElement).toBe(toggle())
  })

  it('wraps Shift+Tab from the toggle to the last control', () => {
    mount()
    open()
    toggle().focus()

    press('Tab', true)

    expect(document.activeElement).toBe(lastControl())
  })

  it('closes with Escape, gives focus back and unlocks the page', () => {
    mount()
    open()

    press('Escape')

    expect(toggle().getAttribute('aria-expanded')).toBe('false')
    expect(toggle().getAttribute('aria-label')).toBe(openMenuLabel)
    expect(document.activeElement).toBe(toggle())
    expect(document.body.style.overflow).toBe('')
  })

  it('stays open below 880px and closes from 880px up', () => {
    mount()
    open()

    resizeTo(879)

    expect(toggle().getAttribute('aria-expanded')).toBe('true')

    resizeTo(880)

    expect(toggle().getAttribute('aria-expanded')).toBe('false')
    expect(document.body.style.overflow).toBe('')
  })
})

describe('MobileNavToggle scroll lock', () => {
  const withScrollbar = (width: number) =>
    Object.defineProperty(document.documentElement, 'clientWidth', {
      configurable: true,
      value: window.innerWidth - width,
    })

  afterEach(() => {
    delete (document.documentElement as unknown as Record<string, unknown>).clientWidth
  })

  it('keeps the room of the scrollbar it hides, and gives it back', () => {
    withScrollbar(15)
    mount()
    open()
    expect(document.body.style.paddingRight).toBe('15px')

    press('Escape')
    expect(document.body.style.paddingRight).toBe('')
  })

  it('adds nothing where scrollbars take no room', () => {
    withScrollbar(0)
    mount()
    open()
    expect(document.body.style.paddingRight).toBe('')
  })
})

describe('MobileNavToggle swipe', () => {
  const WIDTH = 320
  const panelPrototype = HTMLElement.prototype
  const panel = () => document.getElementById('site-nav-panel')!
  const closedBy = () => Number(/translateX\((.+)%\)/.exec(panel().style.transform)?.[1] ?? 0)

  const finger = (pointerId: number) => {
    const at = (clientX: number, buttons: number) => ({
      button: 0,
      buttons,
      clientX,
      clientY: 300,
      pointerId,
    })

    return {
      down: (x: number) => fireEvent.pointerDown(panel(), at(x, 1)),
      leave: (x: number) => fireEvent.pointerLeave(panel(), at(x, 1)),
      move: (x: number, buttons = 1) => fireEvent.pointerMove(panel(), at(x, buttons)),
      up: (x: number) => fireEvent.pointerUp(panel(), at(x, 0)),
    }
  }

  const openFully = async () => {
    mount()
    open()
    await waitFor(() => expect(panel().style.transform).toBe('translateX(0%)'), { timeout: 3000 })
    // The spring ends just after its last frame: pressed before, it's caught.
    await new Promise((resolve) => setTimeout(resolve, 100))
  }

  beforeEach(() => {
    // jsdom has neither layout nor pointer capture.
    Object.defineProperty(panelPrototype, 'offsetWidth', { configurable: true, value: WIDTH })
    Object.defineProperty(panelPrototype, 'setPointerCapture', {
      configurable: true,
      value: () => {},
    })
  })

  afterEach(() => {
    delete (panelPrototype as unknown as Record<string, unknown>).offsetWidth
    delete (panelPrototype as unknown as Record<string, unknown>).setPointerCapture
  })

  it('keeps following the first finger when a second one lands', async () => {
    await openFully()

    const first = finger(1)
    const second = finger(2)

    first.down(100)
    first.move(120)
    first.move(184)
    await waitFor(() => expect(closedBy()).toBe(20))

    second.down(200)
    first.move(216)
    await waitFor(() => expect(closedBy()).toBe(30))

    second.up(200)
    // Held still before letting go: too little to close it.
    await new Promise((resolve) => setTimeout(resolve, 100))
    first.up(216)

    await waitFor(() => expect(panel().style.transform).toBe('translateX(0%)'), { timeout: 3000 })
  })

  it('forgets a press that left the drawer before it became a swipe', async () => {
    await openFully()

    const mouse = finger(1)

    mouse.down(83)
    mouse.leave(76)
    // Released outside, where the drawer can't hear it, then back over it.
    mouse.move(140, 0)
    mouse.move(240, 0)
    await new Promise((resolve) => setTimeout(resolve, 50))

    expect(closedBy()).toBe(0)
  })

  it('follows the link of the click that comes after a swipe, not of the swipe', async () => {
    await openFully()

    let followed = 0
    const swipe = finger(1)

    firstLink().addEventListener('click', () => followed++)

    swipe.down(100)
    swipe.move(120)
    swipe.move(130)
    swipe.up(130)
    // The browser's own click, straight after the release.
    fireEvent.click(firstLink())
    expect(followed).toBe(0)

    // Same again on a touch screen, which sends none.
    swipe.down(100)
    swipe.move(120)
    swipe.move(130)
    swipe.up(130)
    await new Promise((resolve) => setTimeout(resolve, 50))
    fireEvent.click(firstLink())
    expect(followed).toBe(1)
  })
})
