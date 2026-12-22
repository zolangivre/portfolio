import { act, cleanup, fireEvent, render, screen } from '@testing-library/react'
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
