import type { CSSProperties } from 'react'

type MediaHaloProps = {
  className?: string
  /** The photo's tiny preview (placeholder.ts), to glow in its own colours. */
  preview?: string | null
  style?: CSSProperties
}

/**
 * The soft glow behind the image that opens a page: the photo itself, blurred,
 * or the accent. It fills its nearest positioned parent, which must be
 * `isolate` to keep it above the page's background. Outside the image's
 * <ViewTransition>, or it would fly in from the card with it.
 */
export function MediaHalo({ className, preview, style }: MediaHaloProps) {
  return (
    <div
      aria-hidden="true"
      className={className ? `media-halo ${className}` : 'media-halo'}
      style={preview ? { ...style, backgroundImage: `url("${preview}")` } : style}
    />
  )
}
