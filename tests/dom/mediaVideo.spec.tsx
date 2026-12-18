import { act, cleanup, fireEvent, render, screen } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

import { CardVideo } from '@/components/ui/CardVideo'
import { MockupVideo } from '@/components/ui/MockupVideo'

/**
 * The two readers a project page and a project card use for a screen
 * recording (plan 012): a poster in place of a blank frame, no download until
 * asked, no autoplay on a slow or saving connection, and no dead play button
 * when the file is gone.
 */

const labels = { pause: 'Pause', play: 'Lecture' }
const poster = 'https://media.test/poster-w960.webp'
const src = 'https://media.test/demo.mp4'

let play: ReturnType<typeof vi.fn<() => Promise<void>>>
let intersect: (isIntersecting: boolean) => void

beforeEach(() => {
  play = vi.fn<() => Promise<void>>().mockResolvedValue(undefined)
  vi.spyOn(HTMLMediaElement.prototype, 'play').mockImplementation(play)
  vi.spyOn(HTMLMediaElement.prototype, 'pause').mockImplementation(() => {})
  // jsdom lays nothing out: pretend the video has a box (it isn't display:none).
  vi.spyOn(HTMLElement.prototype, 'getClientRects').mockReturnValue([{}] as never)

  vi.stubGlobal(
    'matchMedia',
    vi.fn((query: string) => ({
      addEventListener: vi.fn(),
      // Motion allowed, a mouse is present.
      matches: !query.includes('reduce)') || query.includes('no-preference'),
      media: query,
      removeEventListener: vi.fn(),
    })),
  )
  vi.stubGlobal(
    'IntersectionObserver',
    class {
      constructor(callback: (entries: { isIntersecting: boolean }[]) => void) {
        intersect = (isIntersecting) => callback([{ isIntersecting }])
      }
      disconnect() {}
      observe() {}
      unobserve() {}
    },
  )
})

afterEach(() => {
  cleanup()
  vi.restoreAllMocks()
  vi.unstubAllGlobals()
})

const connection = (value: { effectiveType?: string; saveData?: boolean }) =>
  vi.stubGlobal('navigator', { ...navigator, connection: value })

const video = (name: string) => screen.getByLabelText(name) as HTMLVideoElement

describe('MockupVideo', () => {
  const mockup = (props: { poster?: string | null } = {}) =>
    render(
      <MockupVideo ariaLabel="Démo" height={10} labels={labels} src={src} width={10} {...props} />,
    )

  it('shows the poster', () => {
    mockup({ poster })

    expect(video('Démo').getAttribute('poster')).toBe(poster)
  })

  it('downloads nothing up front when it has a poster', () => {
    mockup({ poster })

    expect(video('Démo').getAttribute('preload')).toBe('none')
  })

  it('reads the metadata when it has no poster, so the first frame can show', () => {
    mockup()

    expect(video('Démo').getAttribute('preload')).toBe('metadata')
    expect(video('Démo').hasAttribute('poster')).toBe(false)
  })

  it('asks for the first frame with #t=0.001', () => {
    mockup()

    expect(video('Démo').getAttribute('src')).toBe(`${src}#t=0.001`)
  })

  it('plays when it scrolls into view on a normal connection', () => {
    mockup({ poster })
    act(() => intersect(true))

    expect(play).toHaveBeenCalledTimes(1)
  })

  it('does not play by itself when the visitor saves data', () => {
    connection({ saveData: true })
    mockup({ poster })
    act(() => intersect(true))

    expect(play).not.toHaveBeenCalled()
  })

  it.each(['slow-2g', '2g', '3g'])(
    'does not play by itself on a %s connection',
    (effectiveType) => {
      connection({ effectiveType })
      mockup({ poster })
      act(() => intersect(true))

      expect(play).not.toHaveBeenCalled()
    },
  )

  it('plays by itself on 4g', () => {
    connection({ effectiveType: '4g', saveData: false })
    mockup({ poster })
    act(() => intersect(true))

    expect(play).toHaveBeenCalledTimes(1)
  })

  it('keeps the play button when it does not autoplay, and plays on click', () => {
    connection({ saveData: true })
    mockup({ poster })
    act(() => intersect(true))
    fireEvent.click(screen.getByRole('button', { name: 'Lecture' }))

    expect(play).toHaveBeenCalledTimes(1)
  })

  it('drops the play/pause button once the file fails to load', () => {
    mockup({ poster })

    expect(screen.getByRole('button', { name: 'Lecture' })).toBeDefined()

    fireEvent.error(video('Démo'))

    expect(screen.queryByRole('button')).toBeNull()
  })

  it('hides the empty frame after an error when there is no poster', () => {
    mockup()
    fireEvent.error(video('Démo'))

    expect(video('Démo').className).toContain('invisible')
  })

  it('leaves the poster visible after an error', () => {
    mockup({ poster })
    fireEvent.error(video('Démo'))

    expect(video('Démo').className).not.toContain('invisible')
  })
})

describe('CardVideo', () => {
  const card = (props: { poster?: string | null } = {}) =>
    render(
      <div className="card-glow" data-testid="card">
        <CardVideo ariaLabel="Aperçu" height={10} src={src} width={10} {...props} />
      </div>,
    )

  const hover = () =>
    act(() => {
      screen.getByTestId('card').dispatchEvent(new Event('pointerenter'))
    })

  it('shows the poster', () => {
    card({ poster })

    expect(video('Aperçu').getAttribute('poster')).toBe(poster)
  })

  it('downloads nothing up front when it has a poster', () => {
    card({ poster })

    expect(video('Aperçu').getAttribute('preload')).toBe('none')
  })

  it('reads the metadata when it has no poster', () => {
    card()

    expect(video('Aperçu').getAttribute('preload')).toBe('metadata')
    expect(video('Aperçu').hasAttribute('poster')).toBe(false)
  })

  it('keeps #t=0.001 on the src', () => {
    card({ poster })

    expect(video('Aperçu').getAttribute('src')).toBe(`${src}#t=0.001`)
  })

  it('previews on hover on a normal connection', () => {
    card({ poster })
    hover()

    expect(play).toHaveBeenCalledTimes(1)
  })

  it('does not preview on hover when the visitor saves data', () => {
    connection({ saveData: true })
    card({ poster })
    hover()

    expect(play).not.toHaveBeenCalled()
  })

  it.each(['slow-2g', '2g', '3g'])('does not preview on a %s connection', (effectiveType) => {
    connection({ effectiveType })
    card({ poster })
    hover()

    expect(play).not.toHaveBeenCalled()
  })

  it('hides the empty frame after an error when there is no poster', () => {
    card()
    fireEvent.error(video('Aperçu'))

    expect(video('Aperçu').className).toContain('invisible')
  })

  it('leaves the poster visible after an error', () => {
    card({ poster })
    fireEvent.error(video('Aperçu'))

    expect(video('Aperçu').className).not.toContain('invisible')
  })
})
