import { describe, expect, it } from 'vitest'

import {
  MEDIA_VARIANT_WIDTHS,
  variantFilename,
  variantSizeName,
  variantUrl,
} from '@/lib/mediaVariants'

describe('MEDIA_VARIANT_WIDTHS', () => {
  it('lists the three nominal widths, smallest first', () => {
    expect([...MEDIA_VARIANT_WIDTHS]).toEqual([480, 960, 1440])
  })
})

describe('variantSizeName', () => {
  it.each([
    [480, 'w480'],
    [960, 'w960'],
    [1440, 'w1440'],
  ])('%i → %s', (width, name) => {
    expect(variantSizeName(width)).toBe(name)
  })
})

describe('variantFilename', () => {
  it('suffixes the extension-less main name with the nominal width, as webp', () => {
    expect(variantFilename('DSCF6066-k3j9', 960)).toBe('DSCF6066-k3j9-w960.webp')
  })

  it('depends on the nominal width only', () => {
    expect(variantFilename('photo', 480)).toBe('photo-w480.webp')
    expect(variantFilename('photo', 1440)).toBe('photo-w1440.webp')
  })
})

describe('variantUrl', () => {
  it('swaps the extension of the last segment for -w{width}.webp', () => {
    expect(variantUrl('https://media.test/DSCF6066-k3j9.webp', 960)).toBe(
      'https://media.test/DSCF6066-k3j9-w960.webp',
    )
  })

  it('also works when the main file is not webp', () => {
    expect(variantUrl('https://media.test/a.png', 480)).toBe('https://media.test/a-w480.webp')
  })

  it('drops a query string', () => {
    expect(variantUrl('https://media.test/a.webp?v=123', 480)).toBe(
      'https://media.test/a-w480.webp',
    )
  })

  it('drops a fragment', () => {
    expect(variantUrl('https://media.test/a.webp#w=480,960', 1440)).toBe(
      'https://media.test/a-w1440.webp',
    )
  })

  it('drops a query and a fragment together', () => {
    expect(variantUrl('https://media.test/a.webp?v=1#w=480', 960)).toBe(
      'https://media.test/a-w960.webp',
    )
  })

  it('only touches the last segment, not dots in the path', () => {
    expect(variantUrl('https://media.test/v1.2/dir.name/a.b.webp', 960)).toBe(
      'https://media.test/v1.2/dir.name/a.b-w960.webp',
    )
  })
})
