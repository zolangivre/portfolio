import { cleanup, render } from '@testing-library/react'
import { afterEach, describe, expect, it } from 'vitest'

import { PageAccent } from '@/components/ui/PageAccent'
import { buildThemeStyle } from '@/lib/theme/palette'

/**
 * The colour of one project or journal page: a <style> after the layout's own,
 * overriding it while the page is shown, and nothing at all for a page that has
 * no colour of its own.
 */

afterEach(cleanup)

describe('PageAccent', () => {
  it.each([undefined, null, ''])('renders nothing for %j', (color) => {
    const { container } = render(<PageAccent color={color} />)

    expect(container.innerHTML).toBe('')
    expect(document.head.querySelector('style')).toBeNull()
  })

  it('sets the page colour in light and in dark, over the site secondary colour too', () => {
    const { container } = render(<PageAccent color="sky" />)
    const styles = container.querySelectorAll('style')

    expect(styles).toHaveLength(1)
    expect(styles[0]!.textContent).toBe(buildThemeStyle('sky', null))
  })

  // With `href` or `precedence`, React moves the tag to <head> and keeps it
  // after the page is gone: the next page would stay in this colour.
  it('stays where it is rendered and leaves with the page', () => {
    const { container, unmount } = render(<PageAccent color="sky" />)

    expect(container.querySelector('style')).not.toBeNull()
    expect(document.head.querySelector('style')).toBeNull()

    unmount()

    expect(document.querySelector('style')).toBeNull()
  })
})
