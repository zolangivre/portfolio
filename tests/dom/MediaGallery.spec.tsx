import { act, cleanup, fireEvent, render, screen } from '@testing-library/react'
import type { ReactNode } from 'react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

import { MediaGallery } from '@/components/ui/MediaGallery'
import { getDictionary } from '@/lib/i18n/dictionary'

vi.mock('@/components/ui/Reveal', () => ({
  Reveal: ({ children }: { children: ReactNode }) => <>{children}</>,
}))

const labels = getDictionary('fr').lightbox

const image = (id: string, alt: string) => ({
  alt,
  height: 900,
  id,
  mimeType: 'image/webp',
  src: `https://media.test/${id}.webp`,
  width: 1200,
})

const video = (id: string, alt: string) => ({
  alt,
  height: 900,
  id,
  mimeType: 'video/mp4',
  src: `https://media.test/${id}.mp4`,
  width: 1600,
})

const mount = (images: ReturnType<typeof image>[]) =>
  render(<MediaGallery images={images} labels={labels} />)

beforeEach(() => {
  vi.stubGlobal('matchMedia', (query: string) => ({
    addEventListener() {},
    matches: false,
    media: query,
    removeEventListener() {},
  }))
})

afterEach(() => {
  cleanup()
  delete (HTMLMediaElement.prototype as unknown as Record<string, unknown>).error
})

describe('MediaGallery video tile', () => {
  it('reserves the proportions of its poster', () => {
    const { container } = render(
      <MediaGallery
        images={[
          {
            alt: 'Démo',
            id: 'videos-1',
            mimeType: 'video/mp4',
            poster: 'https://media.test/poster.webp',
            posterSize: { height: 804, width: 1280 },
            src: 'https://media.test/demo.mp4',
          },
        ]}
        labels={labels}
      />,
    )
    const tile = container.querySelector('video')!

    expect([tile.getAttribute('width'), tile.getAttribute('height')]).toEqual(['1280', '804'])
  })
})

describe('MediaGallery failed media', () => {
  it('drops the tile of an image whose file fails, and keeps the others', () => {
    mount([
      image('media-1', 'Première'),
      image('media-2', 'Deuxième'),
      image('media-3', 'Troisième'),
    ])

    fireEvent.error(screen.getByAltText('Deuxième'))

    expect(screen.queryByRole('button', { name: 'Deuxième' })).toBeNull()
    expect(screen.getByRole('button', { name: 'Première' })).toBeTruthy()
    expect(screen.getByRole('button', { name: 'Troisième' })).toBeTruthy()
  })

  it('drops the tile of a video whose error is already set on mount', () => {
    // jsdom implements no media loading: declare the failure the browser would have recorded.
    Object.defineProperty(HTMLMediaElement.prototype, 'error', {
      configurable: true,
      get: () => ({ code: 4 }),
    })

    mount([image('media-1', 'Photo'), video('videos-2', 'Clip cassé')])

    expect(screen.queryByRole('button', { name: 'Clip cassé' })).toBeNull()
    expect(screen.getByRole('button', { name: 'Photo' })).toBeTruthy()
  })

  it('drops the tile of a video that fires error after mount', () => {
    const { container } = mount([image('media-1', 'Photo'), video('videos-2', 'Clip')])

    act(() => {
      fireEvent.error(container.querySelector('video')!)
    })

    expect(screen.queryByRole('button', { name: 'Clip' })).toBeNull()
    expect(screen.getByRole('button', { name: 'Photo' })).toBeTruthy()
  })

  it('keeps a video that has not failed', () => {
    mount([video('videos-1', 'Clip sain')])

    expect(screen.getByRole('button', { name: 'Clip sain' })).toBeTruthy()
  })
})
