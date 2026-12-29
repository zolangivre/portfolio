import { cleanup, render, screen, waitFor } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'

import { Shelf } from '@/components/ui/Shelf'

/** jsdom lays nothing out: three cards 300px wide, in a 300px row, no gutter. */
const mount = (scrollLeft: number) => {
  vi.spyOn(Element.prototype, 'scrollLeft', 'get').mockReturnValue(scrollLeft)
  vi.spyOn(Element.prototype, 'scrollWidth', 'get').mockReturnValue(900)
  vi.spyOn(Element.prototype, 'clientWidth', 'get').mockReturnValue(300)
  vi.spyOn(Element.prototype, 'getBoundingClientRect').mockImplementation(function (this: Element) {
    const index = Number((this as HTMLElement).dataset.index ?? Number.NaN)

    return { left: Number.isNaN(index) ? 0 : index * 300 - scrollLeft } as DOMRect
  })

  render(
    <Shelf navLabel="Projets" titles={['Alpha', 'Beta', 'Gamma']}>
      <div className="shelf" style={{ scrollPaddingInlineStart: 0 }}>
        <div data-index="0" />
        <div data-index="1" />
        <div data-index="2" />
      </div>
    </Shelf>,
  )
}

const current = () =>
  screen
    .getAllByRole('button')
    .filter((dot) => dot.getAttribute('aria-current') === 'true')
    .map((dot) => dot.getAttribute('aria-label'))

afterEach(() => {
  cleanup()
  vi.restoreAllMocks()
})

describe('Shelf dots', () => {
  it('start on the first card', () => {
    mount(0)

    expect(current()).toStrictEqual(['Alpha'])
  })

  // Back on the page, the row is on its card before the dots listen to it.
  it('start on the card a row already scrolled is on', async () => {
    mount(300)

    await waitFor(() => expect(current()).toStrictEqual(['Beta']))
  })
})
