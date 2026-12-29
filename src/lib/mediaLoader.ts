'use client'

import { pickVariant } from './mediaVariants'

/**
 * The next/image loader (`images.loaderFile` in next.config.ts). There is no
 * optimizer behind it — with a custom loader Next answers 404 on
 * `/_next/image`, so Vercel transforms nothing. It only picks, among the
 * copies Payload already generated, the smallest one at least as wide as the
 * browser asks for; past the widest, the main file.
 *
 * Which copies exist travels in the src's `#w=` fragment, set by
 * `getImageSrc` (lib/media.ts): a loader gets `{ src, width, quality }` and
 * nothing else. `quality` is ignored — the copies are encoded once, at upload.
 */
export default function mediaLoader({
  src,
  width,
}: {
  quality?: number
  src: string
  width: number
}): string {
  return pickVariant(src, width)
}
