import { cleanup, render } from '@testing-library/react'
import { renderToStaticMarkup } from 'react-dom/server'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

/**
 * The typed title of a project or journal page (plan 034) is server HTML typed
 * by CSS: the whole title is there once, one element per letter, each told its
 * place. jsdom plays no CSS, so the typing itself is left to the e2e specs.
 */
let AnimatedTitle: typeof import('@/components/ui/AnimatedTitle').AnimatedTitle
let memory: typeof import('@/lib/navigationMemory')

beforeEach(async () => {
  // A fresh navigation memory for each test: it is module state.
  vi.resetModules()
  memory = await import('@/lib/navigationMemory')
  AnimatedTitle = (await import('@/components/ui/AnimatedTitle')).AnimatedTitle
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

const family = '👨\u200D👩\u200D👧'
const accented = 'e\u0301'
const title = `Un titr${accented} ${family} assez long`

const graphemes = (text: string) =>
  [...new Intl.Segmenter(undefined, { granularity: 'grapheme' }).segment(text)].map(
    (part) => part.segment,
  )

const serverHtml = (text = title) => {
  const container = document.createElement('div')

  container.innerHTML = renderToStaticMarkup(<AnimatedTitle title={text} />)

  return container
}

const lettersOf = (container: Element) => [
  ...container.querySelectorAll<HTMLElement>('h1 .typed-letter'),
]

const typedBlock = (container: Element) => container.querySelector('h1 > .typed-letters')!

describe('AnimatedTitle server HTML', () => {
  it('labels the h1 with the title', () => {
    expect(serverHtml().querySelector('h1')!.getAttribute('aria-label')).toBe(title)
  })

  it('holds one child, hidden from assistive technology, with the title once', () => {
    const heading = serverHtml().querySelector('h1')!

    expect(heading.children).toHaveLength(1)
    expect(heading.firstElementChild!.getAttribute('aria-hidden')).toBe('true')
    expect(heading.firstElementChild!.classList.contains('typed-letters')).toBe(true)
    expect(heading.textContent).toBe(title)
  })

  it('gives each grapheme, spaces included, its own element and its place', () => {
    const letters = lettersOf(serverHtml())

    expect(letters.map((letter) => letter.textContent)).toEqual(graphemes(title))
    expect(letters.map((letter) => letter.style.getPropertyValue('--letter'))).toEqual(
      graphemes(title).map((_, index) => String(index)),
    )
    // Nothing between the letters: no cursor element, no untyped rest.
    expect(typedBlock(serverHtml()).children).toHaveLength(letters.length)
  })

  it('hides nothing inline, so nothing waits for hydration to show', () => {
    const container = serverHtml()

    expect(lettersOf(container).length).toBeGreaterThan(0)
    expect(container.innerHTML).not.toMatch(/opacity\s*:\s*0(?![\d.])/)
    expect(container.innerHTML).not.toMatch(/color\s*:\s*transparent/)
  })

  it('is not marked as a return', () => {
    const container = serverHtml()

    expect(typedBlock(container).hasAttribute('data-returning')).toBe(false)
  })
})

describe('AnimatedTitle in the browser', () => {
  it('renders new letters for a new title, typed from the start again', () => {
    const { container, rerender } = render(<AnimatedTitle title="Ancien titre" />)
    const before = typedBlock(container)

    rerender(<AnimatedTitle title="Nouveau" />)

    expect(container.querySelector('h1')!.getAttribute('aria-label')).toBe('Nouveau')
    expect(lettersOf(container).map((letter) => letter.textContent)).toEqual(graphemes('Nouveau'))
    // A new element, not the old one refilled: its CSS animations start over.
    expect(typedBlock(container)).not.toBe(before)
  })

  it('is not marked on a page reached by a link', () => {
    memory.startAt('/fr/projects')
    const { container } = render(<AnimatedTitle title={title} />)

    expect(typedBlock(container).hasAttribute('data-returning')).toBe(false)
  })

  it.each([
    ['history', () => memory.noteHistoryMove('/fr/projects/alpha')],
    ['a back link', () => memory.requestReturn('/fr/projects/alpha')],
  ])('is marked on a page come back to through %s', (_, comeBack) => {
    memory.startAt('/fr/projects')
    comeBack()
    const { container } = render(<AnimatedTitle title={title} />)

    expect(typedBlock(container).hasAttribute('data-returning')).toBe(true)
  })

  it('keeps the mark once arrived, but types a title edited afterwards', () => {
    memory.startAt('/fr/projects')
    memory.noteHistoryMove('/fr/projects/alpha')
    const { container, rerender } = render(<AnimatedTitle title="Ancien titre" />)

    memory.arrive('/fr/projects/alpha')
    rerender(<AnimatedTitle title="Ancien titre" />)

    expect(typedBlock(container).hasAttribute('data-returning')).toBe(true)

    rerender(<AnimatedTitle title="Nouveau" />)

    expect(typedBlock(container).hasAttribute('data-returning')).toBe(false)
  })
})
