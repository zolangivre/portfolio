import type { Media, Video } from '@/payload-types'

import {
  MEDIA_VARIANT_WIDTHS,
  pickVariant,
  VARIANTS_FRAGMENT,
  variantSizeName,
} from './mediaVariants'

/**
 * Either kind of upload once resolved to a document. `media` and `videos` are
 * separate collections only because they need different upload transports
 * (see collections/Videos.ts) — everything downstream treats them alike, and
 * both carry the url/alt/mimeType/width/height this module reads.
 */
export type MediaDoc = Media | Video

/**
 * A polymorphic `['media', 'videos']` relation as Payload stores it. The value
 * is the document at depth >= 1 and a bare id when the query didn't populate
 * it, which is why every read goes through `asMediaDoc`.
 */
export type MediaRelation =
  | { relationTo: 'media'; value: Media | number }
  | { relationTo: 'videos'; value: Video | number }
  | null
  | undefined

export const isVideo = (mimeType: string | null | undefined): boolean =>
  Boolean(mimeType?.startsWith('video/'))

/** The document behind a polymorphic relation, or null if it wasn't resolved. */
export const asMediaDoc = (relation: MediaRelation): MediaDoc | null => {
  const value = relation?.value

  return value && typeof value === 'object' ? value : null
}

/**
 * Videos are uploaded straight from the browser to R2, which skips the
 * `withUniqueSuffix` hook that gives every image a one-off filename. Payload
 * still refuses a name a live doc already holds, but deleting a video and
 * re-uploading one called the same thing lands on the identical R2 key — and
 * Cloudflare's edge, plus any browser that cached it, keeps serving the old
 * bytes. Stamping the url with `updatedAt` makes each saved version its own
 * cache entry. It also busts on an edit that didn't touch the file (renaming
 * the alt text, say), which costs one origin fetch and nothing else.
 */
const withCacheKey = (url: string, media: MediaDoc): string => {
  if (!isVideo(media.mimeType) || !media.updatedAt) {
    return url
  }

  const version = Date.parse(media.updatedAt)

  return Number.isNaN(version) ? url : `${url}?v=${version}`
}

export const getMediaUrl = (media: MediaDoc | number | null | undefined): string | null => {
  if (!media || typeof media === 'number') {
    return null
  }

  return media.url ? withCacheKey(media.url, media) : null
}

/**
 * The src to give next/image for an upload: its url, plus a `#w=` fragment
 * listing the smaller copies Payload generated (see lib/mediaVariants.ts),
 * which the loader (lib/mediaLoader.ts) turns into a srcSet.
 *
 * A copy is listed only if it exists and is narrower than the main file. A
 * portrait capped on its height can be narrower than 1440, its `w1440` then
 * being the heavier of the two.
 *
 * The fragment is there even when it lists nothing (an SVG, a small image, an
 * upload from before the variants): the loader's output then still differs
 * from its input, which is what keeps Next from warning that the loader
 * "does not implement width". A plain `getMediaUrl` handed to <Image> does
 * get that warning in dev — the sign of a call site that was missed.
 */
export const getImageSrc = (media: MediaDoc | number | null | undefined): string | null => {
  const url = getMediaUrl(media)

  if (!url || !media || typeof media === 'number') {
    return null
  }

  const sizes: Partial<Record<string, { url?: string | null; width?: number | null }>> | null =
    'sizes' in media ? (media.sizes ?? null) : null
  const widths = MEDIA_VARIANT_WIDTHS.filter((width) => {
    const size = sizes?.[variantSizeName(width)]

    return Boolean(size?.url) && (!media.width || (size?.width ?? width) < media.width)
  })

  return `${url}${VARIANTS_FRAGMENT}${widths.join(',')}`
}

/**
 * The poster of a video, as a plain url (a `<video poster>` takes one file,
 * no srcSet): the smallest copy at least `width` wide, else the main file.
 */
export const getPosterUrl = (video: Video | null | undefined, width: number): string | null => {
  const poster = video?.poster
  const src = poster && typeof poster === 'object' ? getImageSrc(poster) : null

  return src ? pickVariant(src, width) : null
}

/**
 * The size of a video's poster, null for anything else. Uploaded straight to
 * R2, a video rarely has a size of its own, and what it shows before playing
 * is the poster: its proportions are the ones to reserve.
 */
export const getPosterSize = (
  media: MediaDoc | null | undefined,
): { height: number; width: number } | null => {
  const poster = media && 'poster' in media ? media.poster : null

  return poster && typeof poster === 'object' && poster.width && poster.height
    ? { height: poster.height, width: poster.width }
    : null
}

/** The url behind a polymorphic relation — `asMediaDoc` then `getMediaUrl`. */
export const getRelationUrl = (relation: MediaRelation): string | null =>
  getMediaUrl(asMediaDoc(relation))

/**
 * next/image props for the blurred preview Payload stored with an image
 * (see src/lib/placeholder.ts): shown at once, replaced by the photo when
 * it has loaded. Empty when there's none (SVGs, PDFs, videos, older rows).
 */
export const placeholderProps = (
  media: MediaDoc | Pick<Media, 'placeholder'> | number | null | undefined,
): { blurDataURL?: string; placeholder?: 'blur' } => {
  const preview =
    media && typeof media === 'object' && 'placeholder' in media ? media.placeholder : null

  return preview ? { blurDataURL: preview, placeholder: 'blur' } : {}
}
