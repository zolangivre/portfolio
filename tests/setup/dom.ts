import { createRequire } from 'node:module'

import mediaLoader from '@/lib/mediaLoader'

/**
 * next/image in the production build runs with the `images` block of
 * next.config.ts: a custom loader (src/lib/mediaLoader.ts) and the device
 * sizes below. Under vitest `next` is a plain node dependency, so none of
 * that is applied — `<Image>` would use Next's default loader and write
 * `/_next/image?url=…` into every srcSet.
 *
 * Next reads its loader and its config with `require()`, which Vite's alias
 * doesn't reach, so both are set on the modules Node already cached:
 *  - `next/dist/shared/lib/image-loader` is replaced by mediaLoader;
 *  - `imageConfigDefault` (what `prepareImageConfig` falls back on when the
 *    bundler's `__NEXT_IMAGE_OPTS` define is absent, as here) is mutated to
 *    the same values as next.config.ts. `__NEXT_IMAGE_OPTS` itself can't
 *    carry them: an env var is a string, the bundler injects an object.
 */
const nodeRequire = createRequire(import.meta.url)

const loaderPath = nodeRequire.resolve('next/dist/shared/lib/image-loader')

nodeRequire.cache[loaderPath] = {
  children: [],
  exports: { __esModule: true, default: mediaLoader },
  filename: loaderPath,
  id: loaderPath,
  loaded: true,
  paths: [],
} as unknown as NodeJS.Module

const { imageConfigDefault } = nodeRequire('next/dist/shared/lib/image-config') as {
  imageConfigDefault: Record<string, unknown>
}

Object.assign(imageConfigDefault, {
  deviceSizes: [480, 960, 1440, 1920],
  imageSizes: [],
  loader: 'custom',
  unoptimized: false,
})
