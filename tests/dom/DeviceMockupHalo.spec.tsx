import { cleanup, render, screen } from '@testing-library/react'
import type { ReactNode } from 'react'
import { afterEach, describe, expect, it, vi } from 'vitest'

import { DeviceMockup, type MockupFrame } from '@/components/ui/DeviceMockup'
import type { Media } from '@/payload-types'

/**
 * The halo behind a project's device: on its page only, never on a card, and
 * outside the element shared with the card, so the device arrives from the card
 * without carrying the halo along.
 */

// ViewTransition draws nothing in the DOM: a marker shows what it wraps.
vi.mock('react', async (importOriginal) => ({
  ...(await importOriginal<typeof import('react')>()),
  ViewTransition: ({ children, name }: { children: ReactNode; name: string }) => (
    <div data-testid={`shared-${name}`}>{children}</div>
  ),
}))

const image = {
  alt: 'Capture',
  createdAt: '2026-01-01T00:00:00.000Z',
  height: 1206,
  id: 1,
  mimeType: 'image/png',
  updatedAt: '2026-01-01T00:00:00.000Z',
  url: '/api/media/file/capture.png',
  width: 1920,
} as Media

const frames: MockupFrame[] = ['phone', 'desktop', 'custom']

const mockup = (props: {
  frame: MockupFrame
  transitionName?: string
  variant?: 'card' | 'featured' | 'page'
}) =>
  render(
    <DeviceMockup
      fallbackAlt="Projet"
      image={{ relationTo: 'media', value: image }}
      videoLabels={{ pause: 'Pause', play: 'Lecture' }}
      {...props}
    />,
  )

const halos = () => document.querySelectorAll('.media-halo')

afterEach(cleanup)

describe('DeviceMockup halo', () => {
  it.each(frames)('%s: one halo on the project page, outside the shared element', (frame) => {
    mockup({ frame, transitionName: 'project-media-x' })

    expect(halos()).toHaveLength(1)
    expect(halos()[0]!.getAttribute('aria-hidden')).toBe('true')

    const shared = screen.getByTestId('shared-project-media-x')

    expect(shared.contains(screen.getByRole('img', { name: 'Capture' }))).toBe(true)
    expect(shared.querySelector('.media-halo')).toBeNull()
  })

  it.each(frames)('%s: the accent colour, not the capture', (frame) => {
    mockup({ frame })

    expect(halos()).toHaveLength(1)
    expect((halos()[0] as HTMLElement).style.backgroundImage).toBe('')
  })

  it.each(['card', 'featured'] as const)('never on a %s', (variant) => {
    for (const frame of frames) {
      mockup({ frame, transitionName: `project-media-${frame}`, variant })
    }

    expect(screen.getAllByRole('img', { name: 'Capture' })).toHaveLength(frames.length)
    expect(halos()).toHaveLength(0)
  })
})
