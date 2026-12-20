import { captureException } from '@sentry/nextjs'
import { screen } from '@testing-library/react'
import { act } from 'react'
import { createRoot, type Root } from 'react-dom/client'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

import GlobalError from '@/app/global-error'
import { getDictionary } from '@/lib/i18n/dictionary'

vi.mock('@sentry/nextjs', () => ({ captureException: vi.fn() }))

/**
 * global-error.tsx replaces the root layout, so it renders its own <html>
 * and <body>: it is mounted on `document` itself, as React does for a root
 * layout, instead of inside a container.
 */
const fr = getDictionary('fr').routeError
const en = getDictionary('en').routeError
const error = new Error('boom')

let root: Root
let reload: ReturnType<typeof vi.fn>

;(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true

beforeEach(() => {
  reload = vi.fn()
  vi.stubGlobal('location', { ...window.location, reload })
  root = createRoot(document)
  act(() => {
    root.render(<GlobalError error={error} />)
  })
})

afterEach(() => {
  act(() => root.unmount())
})

describe('GlobalError', () => {
  it('shows both languages, French first', () => {
    const french = screen.getByText(fr.title)
    const english = screen.getByText(en.title)

    expect(screen.getByText(fr.description)).toBeTruthy()
    expect(screen.getByText(en.description)).toBeTruthy()
    expect(french.compareDocumentPosition(english) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy()
  })

  it('marks the English block lang="en" and the page lang="fr"', () => {
    expect(document.documentElement.getAttribute('lang')).toBe('fr')
    expect(screen.getByText(en.title).closest('[lang="en"]')).not.toBeNull()
    expect(screen.getByText(en.description).closest('[lang="en"]')).not.toBeNull()
    expect(screen.getByText(fr.title).closest('[lang="en"]')).toBeNull()
  })

  it('has a single button, which reloads the page', () => {
    const buttons = screen.getAllByRole('button')

    expect(buttons).toHaveLength(1)
    expect(buttons[0]!.textContent).toBe(`${fr.retry} · ${en.retry}`)

    act(() => buttons[0]!.click())

    expect(reload).toHaveBeenCalledTimes(1)
  })

  it('reports the error to Sentry', () => {
    expect(captureException).toHaveBeenCalledWith(error)
  })

  it('titles the page in both languages', () => {
    expect(document.title).toBe(`${fr.title} · ${en.title}`)
  })
})
