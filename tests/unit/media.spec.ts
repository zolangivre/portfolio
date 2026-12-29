import { describe, expect, it } from 'vitest'

import {
  asMediaDoc,
  getImageSrc,
  getMediaUrl,
  getPosterSize,
  getPosterUrl,
  getRelationUrl,
  isVideo,
  type MediaDoc,
} from '@/lib/media'
import type { Video } from '@/payload-types'

const updatedAt = '2026-09-23T12:00:00.000Z'
const version = Date.parse(updatedAt)

const image = {
  id: 1,
  mimeType: 'image/webp',
  updatedAt,
  url: 'https://media.test/a.webp',
} as MediaDoc
const video = {
  id: 2,
  mimeType: 'video/mp4',
  updatedAt,
  url: 'https://media.test/b.mp4',
} as MediaDoc

describe('isVideo', () => {
  it.each([
    ['video/mp4', true],
    ['video/webm', true],
    ['image/png', false],
    [null, false],
    [undefined, false],
  ])('%s → %s', (mimeType, expected) => {
    expect(isVideo(mimeType)).toBe(expected)
  })
})

describe('getMediaUrl', () => {
  it('returns an image url as is', () => {
    expect(getMediaUrl(image)).toBe('https://media.test/a.webp')
  })

  // Videos skip the unique-filename hook, so a re-upload under the same name
  // lands on the same R2 key; the version keeps caches from serving the old one.
  it('versions a video url with its updatedAt', () => {
    expect(getMediaUrl(video)).toBe(`https://media.test/b.mp4?v=${version}`)
  })

  it.each([
    ['no updatedAt', { ...video, updatedAt: undefined }],
    ['an unparseable updatedAt', { ...video, updatedAt: 'yesterday' }],
  ])('leaves a video url alone with %s', (_label, media) => {
    expect(getMediaUrl(media as MediaDoc)).toBe('https://media.test/b.mp4')
  })

  it.each([
    ['an unpopulated id', 42],
    ['null', null],
    ['undefined', undefined],
    ['a doc without url', { ...image, url: null }],
  ])('returns null for %s', (_label, media) => {
    expect(getMediaUrl(media as MediaDoc)).toBeNull()
  })
})

describe('polymorphic relations', () => {
  it('resolves a populated relation', () => {
    expect(asMediaDoc({ relationTo: 'videos', value: video as never })).toBe(video)
    expect(getRelationUrl({ relationTo: 'videos', value: video as never })).toBe(
      `https://media.test/b.mp4?v=${version}`,
    )
  })

  it.each([
    ['an unpopulated id', { relationTo: 'media' as const, value: 7 }],
    ['null', null],
    ['undefined', undefined],
  ])('returns null for %s', (_label, relation) => {
    expect(asMediaDoc(relation)).toBeNull()
    expect(getRelationUrl(relation)).toBeNull()
  })
})

describe('getImageSrc', () => {
  const variant = (width: number) => ({
    filename: `a-w${width}.webp`,
    url: `https://media.test/a-w${width}.webp`,
    width,
  })
  const photo = (extra: Record<string, unknown> = {}) =>
    ({
      id: 3,
      height: 1080,
      mimeType: 'image/webp',
      updatedAt,
      url: 'https://media.test/a.webp',
      width: 1920,
      ...extra,
    }) as MediaDoc

  it('is null without a document, with a bare id, or without a url', () => {
    expect(getImageSrc(null)).toBeNull()
    expect(getImageSrc(undefined)).toBeNull()
    expect(getImageSrc(7)).toBeNull()
    expect(getImageSrc(photo({ url: null }))).toBeNull()
  })

  it('lists every variant narrower than the main file, smallest first', () => {
    const doc = photo({
      sizes: { w1440: variant(1440), w480: variant(480), w960: variant(960) },
    })

    expect(getImageSrc(doc)).toBe('https://media.test/a.webp#w=480,960,1440')
  })

  it('keeps the fragment, empty, when the image has no sizes', () => {
    expect(getImageSrc(photo())).toBe('https://media.test/a.webp#w=')
    expect(getImageSrc(photo({ sizes: {} }))).toBe('https://media.test/a.webp#w=')
  })

  it('lists only the sizes that were generated (a 600px image has w480 only)', () => {
    const doc = photo({
      sizes: { w480: variant(480), w960: { url: null, width: null }, w1440: {} },
      width: 600,
    })

    expect(getImageSrc(doc)).toBe('https://media.test/a.webp#w=480')
  })

  it('skips a variant that is not narrower than the main file', () => {
    // A portrait capped on height: the main file is 1280 wide, its w1440 is
    // wider than that, and w960 is still a real saving.
    const doc = photo({
      height: 1920,
      sizes: { w1440: variant(1440), w480: variant(480), w960: variant(960) },
      width: 1280,
    })

    expect(getImageSrc(doc)).toBe('https://media.test/a.webp#w=480,960')
  })

  it('skips a variant exactly as wide as the main file', () => {
    const doc = photo({ sizes: { w480: variant(480), w960: variant(960) }, width: 960 })

    expect(getImageSrc(doc)).toBe('https://media.test/a.webp#w=480')
  })

  it('leaves an SVG with an empty fragment', () => {
    const svg = {
      id: 4,
      mimeType: 'image/svg+xml',
      updatedAt,
      url: 'https://media.test/logo.svg',
    } as MediaDoc

    expect(getImageSrc(svg)).toBe('https://media.test/logo.svg#w=')
  })

  it('builds on the versioned url of a video', () => {
    expect(getImageSrc(video)).toBe(`${getMediaUrl(video)}#w=`)
  })
})

describe('getPosterUrl', () => {
  const sized = (width: number) => ({
    filename: `p-w${width}.webp`,
    url: `https://media.test/p-w${width}.webp`,
    width,
  })
  const withPoster = (poster: unknown) => ({ ...video, poster }) as unknown as Video
  const poster = (extra: Record<string, unknown> = {}) => ({
    id: 9,
    mimeType: 'image/webp',
    url: 'https://media.test/p.webp',
    width: 1920,
    ...extra,
  })
  const all = { w1440: sized(1440), w480: sized(480), w960: sized(960) }

  it('is null without a video, a poster, or a resolved poster', () => {
    expect(getPosterUrl(null, 960)).toBeNull()
    expect(getPosterUrl(undefined, 960)).toBeNull()
    expect(getPosterUrl(withPoster(null), 960)).toBeNull()
    expect(getPosterUrl(withPoster(undefined), 960)).toBeNull()
    expect(getPosterUrl(withPoster(12), 960)).toBeNull()
  })

  it('is null when the poster has no url at all', () => {
    expect(getPosterUrl(withPoster(poster({ sizes: {}, url: null })), 960)).toBeNull()
  })

  it('takes the smallest variant at least as wide as asked', () => {
    const doc = withPoster(poster({ sizes: all }))

    expect(getPosterUrl(doc, 300)).toBe('https://media.test/p-w480.webp')
    expect(getPosterUrl(doc, 960)).toBe('https://media.test/p-w960.webp')
    expect(getPosterUrl(doc, 1440)).toBe('https://media.test/p-w1440.webp')
  })

  it('skips variants that were not generated', () => {
    const doc = withPoster(poster({ sizes: { w480: sized(480), w960: { url: null } } }))

    expect(getPosterUrl(doc, 960)).toBe('https://media.test/p.webp')
  })

  it('falls back to the main file when no variant is wide enough', () => {
    expect(getPosterUrl(withPoster(poster({ sizes: all })), 1920)).toBe('https://media.test/p.webp')
  })

  it('falls back to the main file when there are no variants', () => {
    expect(getPosterUrl(withPoster(poster()), 960)).toBe('https://media.test/p.webp')
  })

  it('returns the bare url, with no fragment', () => {
    expect(getPosterUrl(withPoster(poster({ sizes: all })), 960)).not.toContain('#')
  })
})

describe('getPosterSize', () => {
  const withPoster = (poster: unknown) => ({ ...video, poster }) as unknown as Video

  it('is the size of the poster, which the video shows before it plays', () => {
    expect(getPosterSize(withPoster({ height: 804, id: 9, width: 1280 }))).toEqual({
      height: 804,
      width: 1280,
    })
  })

  it('is null without a poster of a known size', () => {
    expect(getPosterSize(withPoster(null))).toBeNull()
    expect(getPosterSize(withPoster(12))).toBeNull()
    expect(getPosterSize(withPoster({ height: null, id: 9, width: null }))).toBeNull()
    expect(getPosterSize(image)).toBeNull()
    expect(getPosterSize(null)).toBeNull()
  })
})
