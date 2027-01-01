import { readFileSync } from 'node:fs'

import { getPayload, type Payload } from 'payload'
import sharp from 'sharp'
import { afterAll, beforeAll, describe, expect, it, vi } from 'vitest'

import { textToLexicalParagraphs } from '@/lib/richText'
import configPromise from '@/payload.config'

/**
 * Plan 041: the alternative text of `media` and `videos` is written in both
 * languages, still required, and an empty English one falls back to French.
 */

vi.mock('next/cache', () => ({ revalidateTag: vi.fn() }))

type Collection = 'media' | 'videos'
type Locale = 'en' | 'fr'

let payload: Payload
const ids: Record<Collection | 'projects', number[]> = { media: [], projects: [], videos: [] }
let created = 0

const file = async (collection: Collection) => {
  created += 1

  const data =
    collection === 'media'
      ? await sharp({
          create: { background: '#336699', channels: 3, height: 50, width: 100 },
        })
          .png()
          .toBuffer()
      : readFileSync('tests/e2e/assets/clip.webm')
  const [extension, mimetype] =
    collection === 'media' ? ['png', 'image/png'] : ['webm', 'video/webm']

  return { data, mimetype, name: `bilingual-${created}.${extension}`, size: data.length }
}

/** Uploads in French, then adds the English text if there is one. */
const upload = async (collection: Collection, alt: { en?: string; fr: string }) => {
  const doc = await payload.create({
    collection,
    data: { alt: alt.fr },
    file: await file(collection),
    locale: 'fr',
  })

  ids[collection].push(doc.id)

  if (alt.en) {
    await payload.update({ collection, data: { alt: alt.en }, id: doc.id, locale: 'en' })
  }

  return doc.id
}

const readAlt = async (collection: Collection, id: number, locale: Locale, fallback?: false) =>
  (await payload.findByID({ collection, fallbackLocale: fallback, id, locale })).alt

beforeAll(async () => {
  payload = await getPayload({ config: configPromise })
})

afterAll(async () => {
  // Projects first: they point at the uploads, and videos before media.
  for (const collection of ['projects', 'videos', 'media'] as const) {
    for (const id of ids[collection]) {
      await payload.delete({ collection, id, trash: true })
    }
  }
  await payload?.destroy()
})

describe.each(['media', 'videos'] as const)('%s alt', (collection) => {
  it('keeps its own text in each locale', async () => {
    const id = await upload(collection, { en: 'A red boat', fr: 'Un bateau rouge' })

    expect(await readAlt(collection, id, 'fr')).toBe('Un bateau rouge')
    expect(await readAlt(collection, id, 'en')).toBe('A red boat')
  })

  it('reads the French text in English while the English one is empty', async () => {
    const id = await upload(collection, { fr: 'Un phare' })

    expect(await readAlt(collection, id, 'en')).toBe('Un phare')
    expect((await readAlt(collection, id, 'en', false)) ?? null).toBeNull()
  })

  // Holds before the change too: guards against localizing making it optional.
  it('is still required', async () => {
    await expect(
      payload.create({
        collection,
        data: {} as never,
        file: await file(collection),
        locale: 'fr',
      }),
    ).rejects.toMatchObject({
      data: { errors: expect.arrayContaining([expect.objectContaining({ path: 'alt' })]) },
    })
  })
})

describe('alt read through a project, as the site does', () => {
  type Populated = { alt?: string | null }

  const project = async (translated: boolean) => {
    const alt = (fr: string, en: string) => ({ en: translated ? en : undefined, fr })
    const cover = await upload('media', alt('Couverture', 'Cover'))
    const image = await upload('media', alt('Capture', 'Screenshot'))
    const video = await upload('videos', alt('Démonstration', 'Walkthrough'))

    const doc = await payload.create({
      collection: 'projects',
      data: {
        _status: 'published',
        coverImage: cover,
        description: textToLexicalParagraphs('Description.'),
        gallery: [
          { relationTo: 'media', value: image },
          { relationTo: 'videos', value: video },
        ],
        shortDescription: 'En bref.',
        slug: `bilingual-alt-${translated ? 'translated' : 'french-only'}`,
        title: 'Bilingual alt',
      },
      locale: 'fr',
    })

    ids.projects.push(doc.id)

    return doc.id
  }

  /** The cover's alt, then the gallery's: the image, then the video. */
  const alts = async (id: number, locale: Locale, fallbackLocale?: false) => {
    const doc = await payload.findByID({
      collection: 'projects',
      depth: 2,
      fallbackLocale,
      id,
      locale,
    })

    return [doc.coverImage, ...(doc.gallery ?? []).map((item) => item.value)].map(
      (upload) => (upload as Populated).alt ?? null,
    )
  }

  it('gives the cover and the gallery in the language asked for', async () => {
    const id = await project(true)

    expect(await alts(id, 'fr')).toEqual(['Couverture', 'Capture', 'Démonstration'])
    expect(await alts(id, 'en')).toEqual(['Cover', 'Screenshot', 'Walkthrough'])
  })

  it('falls back to French for the cover and the gallery', async () => {
    const id = await project(false)

    expect(await alts(id, 'en')).toEqual(['Couverture', 'Capture', 'Démonstration'])
    expect(await alts(id, 'en', false)).toEqual([null, null, null])
  })
})
