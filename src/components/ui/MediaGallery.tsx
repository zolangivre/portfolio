'use client'

import { useCallback, useEffect, useRef, useState } from 'react'
import { flushSync } from 'react-dom'
import Lightbox from 'yet-another-react-lightbox'
import Video from 'yet-another-react-lightbox/plugins/video'
import Zoom from 'yet-another-react-lightbox/plugins/zoom'
import 'yet-another-react-lightbox/styles.css'

import type { Dictionary } from '@/lib/i18n/dictionary'
import { isVideo } from '@/lib/media'
import { cssEasing, EASE_OUT_PREMIUM } from '@/lib/motion/tokens'

import { FadeImage } from './FadeImage'
import { Reveal } from './Reveal'
import { useVideoFailed } from './useVideoFailed'

// The lightbox animates through the Web Animations API, which can't read var().
const LIGHTBOX_EASING = cssEasing(EASE_OUT_PREMIUM)

type GalleryImage = {
  /** `<collection>-<id>`: ids alone are not unique across media and videos. */
  id: string
  src: string
  alt: string
  mimeType?: string | null
  /** Blurred preview shown while the photo loads (Payload, see placeholder.ts). */
  placeholder?: string | null
  /**
   * A video's poster. The lightbox reuses it rather than a larger one: the
   * thumbnail has already loaded it, so the slide the morph lands on isn't
   * an empty box while a second file arrives.
   */
  poster?: string | null
  /** The poster's own size: the room to keep for the thumbnail that shows it. */
  posterSize?: { height: number; width: number } | null
  width?: number
  height?: number
}

/**
 * A video's thumbnail: its poster, or its first frame (the `#t` fragment
 * makes Safari paint it from the metadata). With a poster nothing is fetched
 * until the lightbox plays it. If the file is known to fail (on mount or
 * later), `onFail` tells the gallery, which drops the tile.
 */
function GalleryVideo({ image, onFail }: { image: GalleryImage; onFail: (id: string) => void }) {
  const videoRef = useRef<HTMLVideoElement>(null)
  const { failed, onError } = useVideoFailed(videoRef)

  useEffect(() => {
    if (failed) onFail(image.id)
  }, [failed, image.id, onFail])

  return (
    <>
      <video
        className={`rounded-inset bg-surface${failed && !image.poster ? ' invisible' : ''}`}
        height={image.posterSize?.height ?? image.height ?? 1200}
        muted
        onError={onError}
        playsInline
        poster={image.poster ?? undefined}
        preload={image.poster ? 'none' : 'metadata'}
        ref={videoRef}
        src={`${image.src}#t=0.001`}
        width={image.posterSize?.width ?? image.width ?? 1600}
      />
      {failed ? null : (
        <span className="absolute inset-0 flex items-center justify-center">
          <span className="media-gallery-play-badge flex h-12 w-12 items-center justify-center rounded-full bg-black/50 text-white">
            <svg fill="currentColor" height="20" viewBox="0 0 24 24" width="20">
              <path d="M8 5v14l11-7z" />
            </svg>
          </span>
        </span>
      )}
    </>
  )
}

/** The one name the open photo and its thumbnail share while one morphs into the other. */
const MORPH_NAME = 'gallery-photo'

/**
 * The lightbox's backdrop gets a layer of its own while the photo flies in.
 * Safari draws no backdrop-filter inside a view transition, so the page
 * showed sharp behind the tint until the morph was over; the blur goes on
 * that layer's group instead (globals.css), which sits over the captured
 * page — blurred from the very first frame, in every browser.
 */
const BACKDROP_NAME = 'lightbox-backdrop'

function lightboxBackdrop() {
  return document.querySelector<HTMLElement>('.yarl__portal')
}

type ViewTransitionDocument = Document & {
  startViewTransition: (update: () => void | Promise<void>) => { finished: Promise<void> }
}

function canMorph(): boolean {
  return (
    'startViewTransition' in document &&
    !window.matchMedia('(prefers-reduced-motion: reduce)').matches
  )
}

/** The photo or video on the lightbox's current slide. */
function lightboxMedia() {
  return document.querySelector<HTMLElement>('.yarl__slide_current img, .yarl__slide_current video')
}

/**
 * Polls for the lightbox's current photo: the lightbox mounts its portal a
 * render or two after `open` flips, and a photo still loading would morph
 * into an empty box. Timers rather than requestAnimationFrame, which the
 * browser holds back while a view transition's update is pending.
 */
async function waitForLightboxMedia(timeout = 400): Promise<HTMLElement | null> {
  const start = performance.now()

  while (performance.now() - start < timeout) {
    const media = lightboxMedia()

    if (media && (!(media instanceof HTMLImageElement) || media.complete)) {
      return media
    }

    await new Promise((resolve) => setTimeout(resolve, 16))
  }

  return lightboxMedia()
}

/** A gallery view transition, and the elements it has named so far. */
type Morph = { named: Set<HTMLElement> }

/** The one on screen, if any: the page can only run one at a time. */
let current: Morph | null = null

function nameFor(morph: Morph, element: HTMLElement | null, name: string) {
  if (element) {
    element.style.viewTransitionName = name
    morph.named.add(element)
  }
}

function clearNames(morph: Morph) {
  for (const element of morph.named) {
    element.style.viewTransitionName = ''
  }

  morph.named.clear()
}

/**
 * In the middle of a morph, a copy of the photo exactly where it is on screen,
 * for the next one to start from; null when it isn't travelling. A real
 * element rather than a different first keyframe: between the two
 * transitions the browser paints the bare page for a frame, and the photo
 * would show at the end of the flight being interrupted.
 */
function photoInFlight(photo: HTMLElement): HTMLElement | null {
  const pseudo = `::view-transition-group(${MORPH_NAME})`
  const travelling = document
    .getAnimations()
    .some(({ effect }) => effect instanceof KeyframeEffect && effect.pseudoElement === pseudo)
  const src =
    photo instanceof HTMLVideoElement
      ? photo.poster
      : photo instanceof HTMLImageElement
        ? photo.currentSrc
        : ''

  if (!travelling || !src) {
    return null
  }

  const { height, transform, width } = getComputedStyle(document.documentElement, pseudo)
  // The lightbox fits a photo inside its box, a tile fills its own.
  const fit = getComputedStyle(photo).objectFit === 'contain' ? 'contain' : 'cover'
  const copy = new Image()

  copy.alt = ''
  copy.decoding = 'sync'
  copy.src = src
  copy.style.cssText = `position: fixed; inset: 0 auto auto 0; z-index: 10000; max-width: none; object-fit: ${fit}; pointer-events: none; transform-origin: 0 0; height: ${height}; transform: ${transform}; width: ${width}`

  return copy
}

/**
 * Runs `update` as a gallery view transition, from `from` to the element
 * `update` gives the photo's name to. The flag on <html> keeps the page
 * itself from cross-fading (globals.css): only the photo travels.
 *
 * It can interrupt the previous one, which the browser then ends on the spot:
 * the photo sets off from where that one had brought it, and what the
 * interrupted one still has to do (its names, its flag, `onEnd`) is dropped.
 */
function runMorph(
  way: 'open' | 'close',
  from: HTMLElement,
  update: (morph: Morph) => void | Promise<void>,
  onEnd: () => void,
) {
  const root = document.documentElement
  const morph: Morph = { named: new Set() }

  const inFlight = photoInFlight(from)

  root.dataset.galleryTransition = way

  if (current) {
    clearNames(current)
  }

  current = morph

  if (inFlight) {
    document.body.append(inFlight)
  }

  nameFor(morph, inFlight ?? from, MORPH_NAME)

  // The lightbox fades out live underneath; its copy of the photo must not
  // linger in that fade while the morph carries it home. At once when the
  // copy above stands in for it, otherwise once it has been captured.
  const hideOriginal = () => {
    if (way === 'close') {
      from.style.visibility = 'hidden'
    }
  }

  if (inFlight) {
    hideOriginal()
  }

  void (document as ViewTransitionDocument)
    .startViewTransition(() => {
      clearNames(morph)
      inFlight?.remove()
      hideOriginal()

      return update(morph)
    })
    .finished.finally(() => {
      clearNames(morph)

      if (current === morph) {
        current = null
        delete root.dataset.galleryTransition
        onEnd()
      }
    })
}

type MediaGalleryProps = {
  ariaLabel?: string
  images: GalleryImage[]
  labels: Dictionary['lightbox']
}

export function MediaGallery({ ariaLabel, images, labels }: MediaGalleryProps) {
  const [index, setIndex] = useState(-1)
  // While a morph runs the lightbox drops its own opening scale (see
  // .yarl__portal.is-morphing): the photo is already travelling into place.
  const [morphing, setMorphing] = useState(false)
  // One lightbox per opening. The library closes on a timer: picking a photo
  // while the last one is still fading out would be undone when it fires.
  const [session, setSession] = useState(0)
  const galleryRef = useRef<HTMLDivElement>(null)
  // The slide on screen, which changes as the visitor swipes through.
  const viewedRef = useRef(-1)
  // Media whose file failed (deleted from storage, broken URL): their tile
  // and their slide go, rather than an empty tile opening an unreadable slide.
  const [failedIds, setFailedIds] = useState<ReadonlySet<string>>(() => new Set())
  const markFailed = useCallback((id: string) => {
    setFailedIds((previous) => (previous.has(id) ? previous : new Set(previous).add(id)))
  }, [])
  const shown = images.filter((image) => !failedIds.has(image.id))
  // A tile can fail while the lightbox is open: it then stays on a slide
  // that exists rather than pointing past the end.
  const openIndex = Math.min(index, shown.length - 1)

  const thumbnail = (at: number) =>
    galleryRef.current
      ?.querySelector(`[data-gallery-index="${at}"]`)
      ?.querySelector<HTMLElement>('img, video') ?? null

  /*
   * Opening and closing are view transitions: the thumbnail and the open
   * photo take turns carrying one name, so the browser moves a single photo
   * between the grid and the full screen — it grows out of the tile that was
   * clicked and shrinks back into the tile of whichever photo is showing when
   * the lightbox closes. The backdrop keeps its own fade underneath
   * (data-gallery-transition stops the page itself from cross-fading).
   */
  function open(at: number) {
    viewedRef.current = at
    const from = thumbnail(at)
    // Only there if a previous one is still closing.
    const closing = lightboxBackdrop()

    const show = () => {
      if (closing) {
        document.documentElement.style.setProperty(
          '--lightbox-from',
          getComputedStyle(closing).opacity,
        )
      }

      flushSync(() => {
        setSession((previous) => previous + 1)
        setIndex(at)
      })
      document.documentElement.style.removeProperty('--lightbox-from')
    }

    if (!canMorph() || !from) {
      show()

      return
    }

    runMorph(
      'open',
      from,
      async (morph) => {
        setMorphing(true)
        show()

        const to = await waitForLightboxMedia()

        // Closed before the photo was ready: the names are the next morph's.
        if (current !== morph) {
          return
        }

        nameFor(morph, to, MORPH_NAME)
        nameFor(morph, lightboxBackdrop(), BACKDROP_NAME)
      },
      () => setMorphing(false),
    )
  }

  // The lightbox only calls `close` once its fade is over; `exiting` fires
  // as it starts, which is when the photo has to set off back to its tile.
  function onExiting() {
    const from = lightboxMedia()
    const to = thumbnail(viewedRef.current)

    if (!canMorph() || !from || !to) {
      return
    }

    runMorph(
      'close',
      from,
      (morph) => {
        nameFor(morph, to, MORPH_NAME)
      },
      () => setMorphing(false),
    )
  }

  // Every file gone: no empty named group for a screen reader to announce.
  if (shown.length === 0) {
    return null
  }

  return (
    <>
      <div aria-label={ariaLabel} className="media-gallery" ref={galleryRef} role="group">
        {shown.map((image, imageIndex) => (
          <Reveal delay={Math.min(imageIndex, 5) * 0.08} key={image.id} scale={0.92}>
            <button
              aria-label={image.alt}
              className="media-gallery-item relative"
              data-cursor="pointer"
              data-cursor-scale="2.1"
              data-gallery-index={imageIndex}
              onClick={() => open(imageIndex)}
              type="button"
            >
              {isVideo(image.mimeType) ? (
                <GalleryVideo image={image} onFail={markFailed} />
              ) : (
                <FadeImage
                  {...(image.placeholder
                    ? { blurDataURL: image.placeholder, placeholder: 'blur' as const }
                    : {})}
                  alt={image.alt}
                  className="rounded-inset bg-surface"
                  height={image.height ?? 1200}
                  onError={() => markFailed(image.id)}
                  sizes="(min-width: 720px) 33vw, 50vw"
                  src={image.src}
                  width={image.width ?? 1600}
                />
              )}
              <span aria-hidden="true" className="media-gallery-overlay rounded-inset" />
            </button>
          </Reveal>
        ))}
      </div>

      <Lightbox
        carousel={{
          // Without intrinsic width/height on the <img>, the browser has no
          // aspect ratio to reserve until the file loads, so it briefly sizes
          // the slide to the default replaced-element box (~2:1, landscape).
          // Landscape images barely move when the real size lands; portrait
          // images snap from wide to tall, reading as a jump behind the
          // opening animation instead of a smooth reveal.
          imageProps: (slide) =>
            slide.width && slide.height ? { height: slide.height, width: slide.width } : {},
        }}
        animation={{
          easing: {
            fade: LIGHTBOX_EASING,
            navigation: LIGHTBOX_EASING,
            swipe: LIGHTBOX_EASING,
          },
          // The fade covers the backdrop, so keep it short — a long one reads
          // as the background being late. The slower part of the opening is
          // the slide's scale (see .yarl__slide), which happens over the top.
          fade: 200,
          swipe: 450,
        }}
        className={morphing ? 'is-morphing' : undefined}
        close={() => setIndex(-1)}
        // The photo follows the finger down and the backdrop fades with it,
        // so dismissing is a throw rather than a hunt for the close button.
        controller={{ closeOnPullDown: true }}
        index={openIndex}
        key={session}
        // Every string the lightbox and its Zoom plugin announce; anything left
        // out is read in English, whatever the page's language.
        labels={{
          Carousel: labels.carouselRole,
          Close: labels.closeLabel,
          Lightbox: labels.dialogLabel,
          Next: labels.nextLabel,
          'Photo gallery': labels.galleryLabel,
          Previous: labels.previousLabel,
          Slide: labels.slideRole,
          'Zoom in': labels.zoomInLabel,
          'Zoom out': labels.zoomOutLabel,
          '{index} of {total}': labels.slideCounter,
        }}
        on={{
          exiting: onExiting,
          view: ({ index: viewed }) => {
            viewedRef.current = viewed
          },
        }}
        open={openIndex >= 0}
        plugins={[Zoom, Video]}
        slides={shown.map((image) =>
          isVideo(image.mimeType)
            ? {
                type: 'video' as const,
                width: image.width,
                height: image.height,
                controls: true,
                poster: image.poster ?? undefined,
                sources: [{ src: image.src, type: image.mimeType ?? 'video/mp4' }],
              }
            : {
                alt: image.alt,
                height: image.height,
                src: image.src,
                width: image.width,
              },
        )}
      />
    </>
  )
}
