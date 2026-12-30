import { ViewTransition, type CSSProperties } from 'react'

import { CardVideo } from '@/components/ui/CardVideo'
import { FadeImage } from '@/components/ui/FadeImage'
import { MediaHalo } from '@/components/ui/MediaHalo'
import { MockupVideo, type MockupVideoLabels } from '@/components/ui/MockupVideo'
import {
  asMediaDoc,
  getImageSrc,
  getMediaUrl,
  getPosterSize,
  getPosterUrl,
  isVideo,
  type MediaDoc,
} from '@/lib/media'
import { SafeImage } from '@/components/ui/SafeImage'
import type { MediaRelation } from '@/lib/media'
import { MEDIA_SHARE } from '@/lib/motion/pageTransitions'

export type MockupFrame = 'phone' | 'desktop' | 'custom'

/** What each frame asks of the media once the page's docs are resolved. */
type FrameProps = {
  alt: string
  /** The small version shown inside a project card. */
  compact?: boolean
  /** Compact, in a featured project's wider card: loads a larger file. */
  large?: boolean
  darkSrc: string | null
  height: number
  /** Of the media actually shown; a screen recording is played, not shown. */
  mimeType?: string | null
  /** Blurred previews (Payload, see placeholder.ts), light and dark. */
  placeholder?: string | null
  darkPlaceholder?: string | null
  /** The page's opener: fetched first, not when it scrolls into view. */
  eager?: boolean
  /** A screen recording's posters (see Videos' `poster`), light and dark. */
  poster?: string | null
  darkPoster?: string | null
  src: string
  videoLabels: MockupVideoLabels
  width: number
}

type MockupMediaProps = FrameProps & {
  /** Applied to the light and the dark element alike. */
  className: string
  sizes: string
}

/**
 * What fills the frame: a capture, or a screen recording of the project
 * walking through itself. Both honour the light/dark pair — only the variant
 * shown by default is fetched first (`eager`), so a hidden twin never competes
 * with the real LCP image for early bandwidth.
 */
function MockupMedia({
  alt,
  className,
  compact,
  darkPlaceholder,
  darkPoster,
  darkSrc,
  eager,
  height,
  mimeType,
  placeholder,
  poster,
  sizes,
  src,
  videoLabels,
  width,
}: MockupMediaProps) {
  const renderOne = (mediaSrc: string, visibility: string, isLight: boolean) => {
    const preview = isLight ? placeholder : darkPlaceholder
    const videoPoster = isLight ? poster : darkPoster
    const previewProps = preview ? { blurDataURL: preview, placeholder: 'blur' as const } : {}

    return compact ? (
      // In a card: no fade (the card has its own entrance) and a recording
      // that only plays on hover — see CardVideo.
      isVideo(mimeType) ? (
        <CardVideo
          ariaLabel={alt}
          className={`${visibility} ${className}`}
          height={height}
          poster={videoPoster}
          src={mediaSrc}
          width={width}
        />
      ) : (
        <SafeImage
          {...previewProps}
          alt={alt}
          className={`${visibility} ${className}`}
          height={height}
          sizes={sizes}
          src={mediaSrc}
          width={width}
        />
      )
    ) : isVideo(mimeType) ? (
      <MockupVideo
        ariaLabel={alt}
        className={className}
        height={height}
        labels={videoLabels}
        poster={videoPoster}
        src={mediaSrc}
        visibilityClassName={visibility}
        width={width}
      />
    ) : (
      <FadeImage
        {...previewProps}
        alt={alt}
        className={`${visibility} ${className}`}
        height={height}
        {...(isLight && eager ? { fetchPriority: 'high', loading: 'eager' } : {})}
        sizes={sizes}
        src={mediaSrc}
        width={width}
      />
    )
  }

  return (
    <>
      {renderOne(src, darkSrc ? 'dark:hidden' : '', true)}
      {darkSrc ? renderOne(darkSrc, 'hidden dark:block', false) : null}
    </>
  )
}

/**
 * What goes behind the glass. Cropped from the top (`object-top`) rather than
 * centred: a first screen keeps its header and hero visible when the capture
 * is a little taller than the device it is placed in.
 */
function Screen(props: Omit<MockupMediaProps, 'className'>) {
  return <MockupMedia {...props} className="h-full w-full object-cover object-top" />
}

/*
 * Both frames are drawn in CSS rather than shipped as images, so they stay
 * crisp at any size and follow the site's own shadows. Every inner offset is
 * a percentage of the device box — that keeps the bezels proportional whether
 * the phone renders at 240px or 420px tall. The radii are named because the
 * shell and the highlight that traces its edge have to stay in step.
 */
const shellClassName =
  'bg-linear-to-br from-neutral-600 via-neutral-800 to-neutral-900 shadow-[0_40px_80px_-32px_rgb(var(--shadow-color)/0.55)]'
const edgeHighlightClassName =
  'pointer-events-none absolute inset-0 ring-1 ring-white/15 ring-inset'
const phoneRadius = '13% / 6%'
const lidRadius = '2.6% / 4.04%'

function PhoneFrame(props: FrameProps) {
  return (
    <div className="relative h-full" style={{ aspectRatio: '9 / 19.5' }}>
      {/* Volume rocker and side button, just enough of them to read as a phone. */}
      <span
        aria-hidden="true"
        className="absolute rounded-l-full bg-neutral-700"
        style={{ height: '6%', left: '-0.9%', top: '20%', width: '1%' }}
      />
      <span
        aria-hidden="true"
        className="absolute rounded-l-full bg-neutral-700"
        style={{ height: '6%', left: '-0.9%', top: '28%', width: '1%' }}
      />
      <span
        aria-hidden="true"
        className="absolute rounded-r-full bg-neutral-700"
        style={{ height: '9%', right: '-0.9%', top: '24%', width: '1%' }}
      />

      <div className={`absolute inset-0 ${shellClassName}`} style={{ borderRadius: phoneRadius }}>
        <div
          className="absolute overflow-hidden bg-black"
          style={{ borderRadius: '11.5% / 5.3%', inset: '1.3% 2.8%' }}
        >
          {/* The phone is height-driven, so its width never tracks the
              viewport: ~237px at lg, ~202px at sm, ~167px below that. */}
          <Screen
            {...props}
            sizes={
              props.compact
                ? props.large
                  ? '170px'
                  : '110px'
                : '(min-width: 1024px) 240px, (min-width: 640px) 205px, 170px'
            }
          />
        </div>

        {/* No Dynamic island drawn here: a simulator capture already has one,
            and a second would sit on top of it. */}

        {/* Light catching the polished edge. */}
        <span
          aria-hidden="true"
          className={edgeHighlightClassName}
          style={{ borderRadius: phoneRadius }}
        />
      </div>
    </div>
  )
}

/**
 * The lid is 16/10.24 rather than a MacBook's outer 16/10.6: what has to match
 * the capture is the screen *inside* the bezels, and those proportions put it
 * at 1.592 — the shape of a 1400x879 Chrome window, so a screen recording of
 * one fills it with nothing trimmed off the edges.
 */
function DesktopFrame(props: FrameProps) {
  return (
    <div className={`flex flex-col items-center ${props.compact ? 'w-[78%]' : 'w-full'}`}>
      {/* Lid */}
      <div
        className={`relative w-full ${shellClassName}`}
        style={{ aspectRatio: '16 / 10.24', borderRadius: lidRadius }}
      >
        <div
          className="absolute overflow-hidden bg-black"
          style={{ borderRadius: '0.9% / 1.45%', inset: '2.6% 1.7%' }}
        >
          {/* The lid is 78% of the container and the screen sits 1.7% inside
              it, so the glass is ~75vw — ~874px at the widest container. */}
          <Screen
            {...props}
            sizes={
              props.compact
                ? props.large
                  ? '(min-width: 1024px) 520px, (min-width: 720px) 42vw, 75vw'
                  : '(min-width: 720px) 300px, 75vw'
                : '(min-width: 1200px) 880px, 75vw'
            }
          />
        </div>
        <span
          aria-hidden="true"
          className="absolute rounded-full bg-neutral-500/70"
          style={{
            height: '0.9%',
            left: '50%',
            top: '1%',
            transform: 'translateX(-50%)',
            width: '0.5%',
          }}
        />
        <span
          aria-hidden="true"
          className={edgeHighlightClassName}
          style={{ borderRadius: lidRadius }}
        />
      </div>

      {/* Base: wider than the lid, with the thumb groove at its centre. */}
      <div
        aria-hidden="true"
        className="relative w-[116%] bg-linear-to-b from-neutral-600 via-neutral-700 to-neutral-800 shadow-[0_24px_40px_-22px_rgb(var(--shadow-color)/0.65)]"
        style={{ aspectRatio: '116 / 2.6', borderRadius: '0 0 10% 10% / 0 0 100% 100%' }}
      >
        <span className="absolute left-1/2 top-0 h-[44%] w-[13%] -translate-x-1/2 rounded-b-full bg-neutral-900/70" />
      </div>
    </div>
  )
}

/**
 * A mockup that was composed elsewhere (Figma, a mockup generator…) and
 * uploaded ready-made: shown as-is, with nothing drawn around it. Works best
 * as a PNG on a transparent background, since it sits straight on the page.
 */
function CustomFrame(props: FrameProps) {
  // Wrapped so the frame is one box, like the drawn devices — a view
  // transition needs a single element to morph.
  return (
    <div className={props.compact ? 'h-full' : 'w-full'}>
      <MockupMedia
        {...props}
        className={
          props.compact
            ? 'h-full w-auto max-w-full object-contain'
            : 'h-auto max-h-[26rem] w-full object-contain sm:max-h-[32rem] lg:max-h-[38rem]'
        }
        sizes={
          props.compact
            ? props.large
              ? '(min-width: 1024px) 660px, 100vw'
              : '(min-width: 720px) 375px, 100vw'
            : '(min-width: 1200px) 1160px, 100vw'
        }
      />
    </div>
  )
}

/*
 * The box a device takes on the page. The halo fills it, so it glows around the
 * device rather than across the whole row. A ready-made mockup gets its size
 * from the upload's proportions: sized by the image itself, the box is empty
 * until the file arrives, and everything below then drops.
 */
const PAGE_BOXES: Record<MockupFrame, string> = {
  custom:
    'w-[min(100%,calc(26rem*var(--mockup-ratio)))] sm:w-[min(100%,calc(32rem*var(--mockup-ratio)))] lg:w-[min(100%,calc(38rem*var(--mockup-ratio)))]',
  desktop: 'w-[78%]',
  // Its own ratio, though the phone has the same: a width that only comes from
  // a child sized by its height is more than some engines work out.
  phone: 'aspect-[9/19.5] h-full',
}

/*
 * Each frame renders the media at its own nominal resolution when the upload
 * has no intrinsic size of its own (videos usually don't) — otherwise the
 * real dimensions win, for every frame alike.
 */
const FRAMES: Record<
  MockupFrame,
  { Component: (props: FrameProps) => React.ReactElement; height: number; width: number }
> = {
  custom: { Component: CustomFrame, height: 1000, width: 1600 },
  desktop: { Component: DesktopFrame, height: 1206, width: 1920 },
  phone: { Component: PhoneFrame, height: 1950, width: 900 },
}

type DeviceMockupProps = {
  /**
   * `card` fills a project card's 16/10 media box instead of opening the
   * project page; the recording then plays on hover only. `featured` is the
   * same in a featured project's wider card, with larger files.
   */
  variant?: 'card' | 'featured' | 'page'
  /** Shown when the chosen upload carries no alt of its own. */
  fallbackAlt: string
  frame: MockupFrame
  image?: MediaRelation
  imageDark?: MediaRelation
  /** This device is the page's largest image: fetch it first. */
  eager?: boolean
  /** A glow of the accent behind the device (page only), when the page has a colour of its own. */
  halo?: boolean
  /**
   * Shared by the card and the page of one project: navigating between them,
   * the browser morphs this device from one into the other.
   */
  transitionName?: string
  /** For the play/pause button a screen recording comes with. */
  videoLabels: MockupVideoLabels
}

/**
 * The first screen of a project shown inside the device it was built for —
 * an iPhone for mobile apps, a MacBook for the web — instead of a logo on
 * empty space. The device sits straight on the page, with no panel behind it.
 * The page's opener, and — compact — what a project card shows.
 *
 * Takes the uploads themselves rather than pre-resolved URLs, so that a
 * project with *only* a dark mockup still gets that file's alt, mime type and
 * dimensions instead of silently falling back to the light slot's.
 */
export function DeviceMockup({
  eager,
  fallbackAlt,
  frame,
  halo,
  image,
  imageDark,
  transitionName,
  variant = 'page',
  videoLabels,
}: DeviceMockupProps) {
  const light = asMediaDoc(image)
  const dark = asMediaDoc(imageDark)
  // A dark-only upload is promoted to the main slot rather than rendered as a
  // twin of nothing — so it is never also the dark variant.
  const primary = light ?? dark
  const secondary = light ? dark : null
  // A recording plays from its plain url; an image goes through the loader,
  // which needs the list of copies its src carries (getImageSrc).
  const srcOf = (doc: MediaDoc | null) =>
    doc && isVideo(doc.mimeType) ? getMediaUrl(doc) : getImageSrc(doc)
  // A poster sized for the frame: a card is never wider than ~960px.
  const posterWidth = variant === 'page' ? 1440 : 960
  const posterOf = (doc: MediaDoc | null) =>
    doc && 'poster' in doc ? getPosterUrl(doc, posterWidth) : null
  const src = srcOf(primary)

  if (!primary || !src) {
    return null
  }

  const { Component, height, width } = FRAMES[frame]
  const compact = variant !== 'page'
  const size = getPosterSize(primary) ?? primary
  const mediaHeight = size.height ?? height
  const mediaWidth = size.width ?? width

  const device = (
    <Component
      alt={primary.alt || fallbackAlt}
      compact={compact}
      large={variant === 'featured'}
      darkPlaceholder={secondary && 'placeholder' in secondary ? secondary.placeholder : null}
      darkPoster={posterOf(secondary)}
      darkSrc={srcOf(secondary)}
      height={mediaHeight}
      mimeType={primary.mimeType}
      placeholder={'placeholder' in primary ? primary.placeholder : null}
      poster={posterOf(primary)}
      eager={eager}
      src={src}
      videoLabels={videoLabels}
      width={mediaWidth}
    />
  )

  const shared = transitionName ? (
    <ViewTransition default="none" name={transitionName} share={MEDIA_SHARE}>
      {device}
    </ViewTransition>
  ) : (
    device
  )

  if (compact) {
    return <div className="absolute inset-0 flex items-center justify-center p-[6%]">{shared}</div>
  }

  return (
    <div
      className={`relative mt-8 flex w-full items-center justify-center ${
        frame === 'phone'
          ? 'h-[26rem] py-4 sm:h-[32rem] sm:py-6 lg:h-[38rem] lg:py-8'
          : 'py-2 sm:py-4'
      }`}
    >
      <div
        className={`relative isolate ${PAGE_BOXES[frame]}`}
        style={{ '--mockup-ratio': mediaWidth / mediaHeight } as CSSProperties}
      >
        {halo ? <MediaHalo /> : null}
        {shared}
      </div>
    </div>
  )
}
