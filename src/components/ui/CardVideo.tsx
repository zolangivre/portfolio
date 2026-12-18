'use client'

import { useEffect, useRef } from 'react'

import { savesData } from '@/lib/connection'

import { useVideoFailed } from './useVideoFailed'

type CardVideoProps = {
  ariaLabel: string
  className?: string
  height: number
  /** Shown at rest and if the file fails (see Videos' `poster`). */
  poster?: string | null
  src: string
  width: number
}

/**
 * A screen recording inside a card's device mockup: it rests on its first
 * frame and plays only while a mouse is over the card — a preview the
 * visitor asks for by pointing, which stops when they leave (so it needs no
 * pause button, unlike the page's own loop, MockupVideo). Nothing plays on
 * touch screens or under reduced motion, and a grid of cards never decodes
 * more than the one being looked at.
 *
 * The `#t` fragment makes Safari paint that first frame from metadata alone;
 * without it, a paused video with `preload="metadata"` stays blank there.
 * With a poster the card rests on it instead and `preload="none"` fetches
 * nothing until the hover — and nothing at all when the visitor saves data
 * or is on a slow connection, where the hover preview is off. If the file
 * fails, the poster stays; with none, the empty video is hidden.
 */
export function CardVideo({ ariaLabel, className, height, poster, src, width }: CardVideoProps) {
  const videoRef = useRef<HTMLVideoElement>(null)
  const { failed, onError } = useVideoFailed(videoRef)

  useEffect(() => {
    const video = videoRef.current
    const card = video?.closest<HTMLElement>('.card-glow')

    if (!video || !card) {
      return
    }

    const canPreview = window.matchMedia(
      '(hover: hover) and (pointer: fine) and (prefers-reduced-motion: no-preference)',
    )

    const onEnter = () => {
      // The light/dark twin the current theme hides (`display: none`) has no
      // box: playing it would download and decode a loop nobody sees.
      if (canPreview.matches && !savesData() && video.getClientRects().length > 0) {
        void video.play().catch(() => {})
      }
    }
    // Back to the frame the card rests on, so the next hover starts over.
    const onLeave = () => {
      video.pause()
      video.currentTime = 0
    }

    card.addEventListener('pointerenter', onEnter)
    card.addEventListener('pointerleave', onLeave)

    return () => {
      card.removeEventListener('pointerenter', onEnter)
      card.removeEventListener('pointerleave', onLeave)
    }
  }, [])

  return (
    <video
      aria-label={ariaLabel}
      className={`${className ?? ''}${failed && !poster ? ' invisible' : ''}`}
      height={height}
      loop
      muted
      onError={onError}
      playsInline
      poster={poster ?? undefined}
      preload={poster ? 'none' : 'metadata'}
      ref={videoRef}
      src={`${src}#t=0.001`}
      width={width}
    />
  )
}
