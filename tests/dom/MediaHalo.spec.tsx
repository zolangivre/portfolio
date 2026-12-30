import { cleanup, render } from '@testing-library/react'
import { afterEach, describe, expect, it } from 'vitest'

import { MediaHalo } from '@/components/ui/MediaHalo'

/**
 * The glow behind the image of a project or journal page. It takes the photo's
 * tiny preview when there is one; without it the stylesheet paints the accent,
 * so nothing inline may cover that. Where it shows: DeviceMockupHalo.spec.tsx.
 */

const preview = 'data:image/webp;base64,UklGRhoAAABXRUJQ'

const halo = (ui: React.ReactElement) => {
  const { container } = render(ui)

  expect(container.children).toHaveLength(1)

  return container.firstElementChild as HTMLDivElement
}

afterEach(cleanup)

describe('MediaHalo', () => {
  it('is one decorative box, hidden from assistive technology', () => {
    const element = halo(<MediaHalo />)

    expect(element.tagName).toBe('DIV')
    expect(element.getAttribute('aria-hidden')).toBe('true')
    expect(element.classList).toContain('media-halo')
    expect(element.textContent).toBe('')
  })

  it('glows with the preview of the photo', () => {
    const { backgroundImage } = halo(<MediaHalo preview={preview} />).style

    expect(backgroundImage).toContain('url(')
    expect(backgroundImage).toContain(preview)
  })

  it.each([undefined, null, ''])('leaves the background to the CSS for %j', (value) => {
    const { style } = halo(<MediaHalo preview={value} />)

    expect(style.backgroundImage).toBe('')
    expect(style.background).toBe('')
  })

  it('takes the size its place gives it', () => {
    const element = halo(
      <MediaHalo className="my-place" preview={preview} style={{ width: '78%' }} />,
    )

    expect(element.classList).toContain('media-halo')
    expect(element.classList).toContain('my-place')
    expect(element.style.width).toBe('78%')
    expect(element.style.backgroundImage).toContain(preview)
  })
})
