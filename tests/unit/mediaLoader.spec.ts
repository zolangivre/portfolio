import { describe, expect, it } from 'vitest'

import mediaLoader from '@/lib/mediaLoader'

const base = 'https://media.test/photo-k3j9.webp'
const load = (src: string, width: number, quality?: number) => mediaLoader({ quality, src, width })

describe('mediaLoader', () => {
  it('picks the smallest variant that is at least as wide as asked', () => {
    expect(load(`${base}#w=480,960,1440`, 300)).toBe('https://media.test/photo-k3j9-w480.webp')
    expect(load(`${base}#w=480,960,1440`, 481)).toBe('https://media.test/photo-k3j9-w960.webp')
    expect(load(`${base}#w=480,960,1440`, 1200)).toBe('https://media.test/photo-k3j9-w1440.webp')
  })

  it('takes a variant of exactly the asked width', () => {
    expect(load(`${base}#w=480,960,1440`, 960)).toBe('https://media.test/photo-k3j9-w960.webp')
  })

  it('only considers the variants the fragment lists', () => {
    // A 600px upload has w480 only: 700 can't be served by a missing w960.
    expect(load(`${base}#w=480`, 300)).toBe('https://media.test/photo-k3j9-w480.webp')
    expect(load(`${base}#w=480`, 700)).toBe(base)
  })

  it('falls back to the main file, without the fragment, when no variant is wide enough', () => {
    expect(load(`${base}#w=480,960,1440`, 1920)).toBe(base)
  })

  it('serves the main file for an empty fragment', () => {
    expect(load(`${base}#w=`, 480)).toBe(base)
  })

  it('serves the main file when there is no fragment', () => {
    expect(load(base, 480)).toBe(base)
  })

  // Uploads keep the name of their file, and a space ends a URL in a srcSet:
  // the browser threw out every candidate.
  it('encodes the spaces of a filename, in a variant and in the main file', () => {
    const named = 'https://media.test/Capture d’écran à 13.16.webp'

    expect(load(`${named}#w=480`, 300)).toBe(
      'https://media.test/Capture%20d’écran%20à%2013.16-w480.webp',
    )
    expect(load(`${named}#w=480`, 1920)).toBe(
      'https://media.test/Capture%20d’écran%20à%2013.16.webp',
    )
    expect(load(named, 480)).toBe('https://media.test/Capture%20d’écran%20à%2013.16.webp')
  })

  it('leaves a URL that is already encoded as it is', () => {
    expect(load('https://media.test/Frame%204.webp#w=480', 300)).toBe(
      'https://media.test/Frame%204-w480.webp',
    )
    expect(load('https://media.test/Frame%204.webp#w=', 300)).toBe(
      'https://media.test/Frame%204.webp',
    )
  })

  it('ignores quality', () => {
    expect(load(`${base}#w=480,960`, 300, 90)).toBe(load(`${base}#w=480,960`, 300, 10))
  })
})
