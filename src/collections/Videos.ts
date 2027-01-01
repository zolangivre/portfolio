import path from 'path'

import type { CollectionConfig } from 'payload'

import {
  revalidateCollectionAfterChange,
  revalidateCollectionAfterDelete,
} from '@/hooks/revalidateSite'
import { readUploadsOrAuthenticated } from '@/lib/access'
import { adminGroups } from '@/lib/adminLabels'

/**
 * Screen recordings, split out of `media` for one reason: size.
 *
 * Uploads to `media` travel through a Vercel function, which rejects any
 * request body over 4.5MB with a 413 (FUNCTION_PAYLOAD_TOO_LARGE) — fine for
 * images, hopeless for a 30MB capture. This collection is served by a second
 * s3Storage instance with `clientUploads: true` (see payload.config.ts), so
 * the browser PUTs the file straight to R2 through a pre-signed URL and the
 * function only ever signs it. No body limit applies.
 *
 * The split exists so that `media` can keep the opposite setting: a
 * server-side upload is what lets sharp run, and sharp is what caps images at
 * 1920px and rewrites them to webp. Turning client uploads on globally to fix
 * videos would have silently switched that off for every image — the exact
 * regression d12b412 was written to undo.
 *
 * Nothing here resizes or transcodes: sharp only handles raster images, so a
 * video passes through untouched either way. Compress before uploading.
 */
export const Videos: CollectionConfig = {
  slug: 'videos',
  trash: true,
  // Same folders as media (see Media.ts).
  folders: true,
  labels: {
    singular: 'Vidéo',
    plural: 'Vidéos',
  },
  admin: {
    group: adminGroups.site,
    description:
      'Captures vidéo (mockups, démos), téléchargées telles quelles par les visiteurs : visez moins de 5 Mo (H.264 en 720p, environ 1,5 Mbit/s, sans piste audio). Ajoutez une affiche, montrée avant la lecture.',
    useAsTitle: 'alt',
    defaultColumns: ['filename', 'alt', 'updatedAt'],
  },
  access: {
    // Same rule as Media: closes the list, not the files.
    read: readUploadsOrAuthenticated,
  },
  hooks: {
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
          'Décrit la vidéo pour les lecteurs d’écran, dans chaque langue. Vide en anglais, il reprend le français.',
      },
    },
    {
      // Shown before playback, and in place of the video when its file fails
      // to load. It also lets the players use `preload="none"`: without it,
      // the first frame has to come from the video itself.
      name: 'poster',
      type: 'upload',
      relationTo: 'media',
      label: 'Affiche',
      filterOptions: { mimeType: { contains: 'image' } },
      admin: {
        description:
          'Image montrée tant que la vidéo n’est pas lancée, et à sa place si elle ne charge pas. Idéalement, la première image de la vidéo.',
      },
    },
  ],
  upload: {
    // Same as Media.
    staticDir: path.join(process.env.UPLOADS_DIR || '', 'videos'),
    // No resizeOptions/formatOptions: see the note above. No `withUniqueSuffix`
    // hook either — it keys off `req.file`, which a client upload never
    // produces. Payload still dedupes via getSafeFileName, so a name in use by
    // a live doc gets suffixed; the gap is delete-then-reupload, which
    // generateFileURL's cache-buster covers in payload.config.ts.
    mimeTypes: ['video/*'],
  },
}
