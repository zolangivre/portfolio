import path from 'path'

import type { CollectionConfig } from 'payload'

import {
  revalidateCollectionAfterChange,
  revalidateCollectionAfterDelete,
} from '@/hooks/revalidateSite'
import { readUploadsOrAuthenticated } from '@/lib/access'
import { adminGroups } from '@/lib/adminLabels'
import { MEDIA_VARIANT_WIDTHS, variantFilename, variantSizeName } from '@/lib/mediaVariants'
import { canHavePlaceholder, makePlaceholder } from '@/lib/placeholder'
import { withUniqueSuffix } from '@/lib/uploadFilename'

export const Media: CollectionConfig = {
  slug: 'media',
  trash: true,
  // Sorted into folders in the admin ("Parcourir par dossier"); the site never
  // reads the folder, so moving a file changes nothing a visitor sees.
  folders: true,
  labels: {
    singular: 'Média',
    plural: 'Médias',
  },
  admin: {
    group: adminGroups.site,
    description:
      'Images, logos et PDF réutilisables un peu partout sur le site. Les captures vidéo ont leur propre rubrique, « Vidéos ».',
    useAsTitle: 'alt',
    defaultColumns: ['filename', 'alt', 'updatedAt'],
  },
  access: {
    // Closes the list, `/api/media`. The files stay publicly fetchable from
    // the R2 custom domain, or from Payload itself when R2 is off.
    read: readUploadsOrAuthenticated,
  },
  hooks: {
    // Runs before Payload reads/resizes the incoming file, so the renamed
    // file is what gets written to R2 *and* what ends up in `doc.filename` /
    // `doc.url`. sharp's webp conversion still rewrites the extension after
    // this, so the suffix sits on the base name where we want it.
    beforeOperation: [
      ({ operation, req }) => {
        if (operation !== 'create' && operation !== 'update') return
        if (!req.file?.name) return

        req.file.name = withUniqueSuffix(req.file.name)
      },
    ],
    // A new or replaced image gets its blurred preview (see placeholder.ts),
    // made from the uploaded file while it's still in memory. Existing
    // images are filled in by scripts/backfill-media-placeholders.ts.
    beforeChange: [
      async ({ data, req }) => {
        if (req.file?.data && canHavePlaceholder(req.file.mimetype)) {
          data.placeholder = await makePlaceholder(req.file.data)
        }

        return data
      },
    ],
    afterChange: [revalidateCollectionAfterChange],
    afterDelete: [revalidateCollectionAfterDelete],
  },
  fields: [
    {
      name: 'alt',
      type: 'text',
      label: 'Texte alternatif',
      required: true,
      localized: true,
      admin: {
        description:
          'Décrit l’image pour les lecteurs d’écran, dans chaque langue. Vide en anglais, il reprend le français.',
      },
    },
    {
      // Generated, never typed: the blurred preview shown while the image
      // loads. Hidden from the editor, still returned to the site.
      name: 'placeholder',
      type: 'text',
      admin: { hidden: true },
    },
  ],
  upload: {
    // Without R2, where files land: `media/`, Payload's default, unless the
    // e2e suite moves its own out of the way (.env.e2e).
    staticDir: path.join(process.env.UPLOADS_DIR || '', 'media'),
    focalPoint: true,
    // Applies to the main uploaded file (not just the named sizes below).
    // Payload only runs this for raster formats it can resize (jpeg/png/gif/
    // webp/tiff/avif) — SVGs, PDFs and videos pass through untouched, so logos
    // stay vector and the résumé PDF is unaffected.
    //
    // Bounding only `width` left portrait photos (phone shots) uncapped on
    // height: at 1920px wide they land near 1920x2900, ~2.3x the pixels of a
    // same-width landscape shot, and correspondingly heavier over the wire.
    // Since nothing here regenerates responsive/optimized variants at request
    // time (see `images.unoptimized` in next.config.ts), that full weight
    // hits the browser every time the lightbox opens one — landscape photos
    // pop in fast, portrait ones visibly lag behind the backdrop. Capping
    // `height` too (with `fit: 'inside'`) bounds the longer edge for either
    // orientation without cropping.
    resizeOptions: {
      width: 1920,
      height: 1920,
      fit: 'inside',
      withoutEnlargement: true,
    },
    formatOptions: {
      format: 'webp',
      options: { quality: 80 },
    },
    // Smaller copies for the srcSet, generated here at upload time so that
    // nothing transforms images at request time (no Vercel optimizer, see
    // `images` in next.config.ts). Width only, no `height`: each copy keeps
    // the photo's proportions. `withoutEnlargement` left unset on purpose:
    // Payload then skips a size wider than the original instead of storing
    // an upscaled copy. Named after the nominal width alone, so the next/image
    // loader can find a copy from the main file's URL (lib/mediaVariants.ts).
    // Uploads from before these sizes are filled in by
    // scripts/backfill-media-variants.ts.
    imageSizes: MEDIA_VARIANT_WIDTHS.map((width) => ({
      name: variantSizeName(width),
      width,
      formatOptions: { format: 'webp' as const, options: { quality: 80 } },
      generateImageName: ({ originalName }: { originalName: string }) =>
        variantFilename(originalName, width),
    })),
    // The admin's list and pickers show the smallest copy, not the 1920px file.
    adminThumbnail: variantSizeName(MEDIA_VARIANT_WIDTHS[0]),
    // Videos deliberately excluded: they belong in the `videos` collection,
    // whose storage instance bypasses the 4.5MB Vercel body limit that a
    // server-side upload here cannot clear. Leaving 'video/*' accepted would
    // just let a large capture be dropped in and fail with an opaque 413.
    mimeTypes: ['image/*', 'application/pdf'],
  },
}
