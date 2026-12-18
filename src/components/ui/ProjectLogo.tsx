import { SafeImage } from '@/components/ui/SafeImage'
import { getImageSrc } from '@/lib/media'
import type { Media } from '@/payload-types'

type ProjectLogoProps = {
  className: string
  /** At the top of a page: loaded with it, not once it scrolls into view. */
  eager?: boolean
  image?: Media | number | null
  imageDark?: Media | number | null
  /** Rendered width in CSS px, for `sizes`. */
  size: number
}

/**
 * A project's cover shown as its logo, straight on the surface it sits on —
 * the uploads are transparent, so no tile or backing behind them. Sized by
 * `className` (height plus a max-width, so a wide wordmark and a square icon
 * read at a similar weight); the intrinsic size keeps the aspect ratio.
 */
export function ProjectLogo({ className, eager, image, imageDark, size }: ProjectLogoProps) {
  const light = typeof image === 'object' ? image : null
  const dark = typeof imageDark === 'object' ? imageDark : null
  const lightUrl = getImageSrc(light)
  const darkUrl = getImageSrc(dark)

  if (!lightUrl && !darkUrl) {
    return null
  }

  // Only the first one is loaded early: next to a light logo, the dark one is
  // hidden by default and would be fetched for nothing.
  const render = (doc: typeof light, src: string, visibility: string, isFirst: boolean) => (
    <SafeImage
      alt=""
      className={`${visibility} w-auto object-contain ${className}`}
      height={doc?.height ?? 640}
      loading={eager && isFirst ? 'eager' : 'lazy'}
      sizes={`${size * 2}px`}
      src={src}
      width={doc?.width ?? 960}
    />
  )

  // Decorative: the title right next to it already names the project.
  return (
    <>
      {lightUrl ? render(light, lightUrl, darkUrl ? 'dark:hidden' : '', true) : null}
      {darkUrl ? render(dark, darkUrl, lightUrl ? 'hidden dark:block' : '', !lightUrl) : null}
    </>
  )
}
