import { getPayload, type Payload } from 'payload'
import { afterAll, beforeAll, describe, expect, it, vi } from 'vitest'

import { textToLexicalParagraphs } from '@/lib/richText'
import { palette } from '@/lib/theme/palette'
import configPromise from '@/payload.config'

/**
 * The colour of a project or journal page: optional, taken from the palette,
 * the same in both languages, and published like the rest of the document.
 */

// Outside a Next request revalidateTag throws and the hooks swallow it.
vi.mock('next/cache', () => ({ revalidateTag: vi.fn() }))

const config = await configPromise

type Collection = 'journal' | 'projects'

let payload: Payload
let categoryId: number
const created: { collection: Collection; id: number }[] = []

const text = () => textToLexicalParagraphs('Texte.')

const create = async (collection: Collection, slug: string, extra: object = {}) => {
  const own =
    collection === 'projects'
      ? { description: text() }
      : { category: categoryId, content: text(), date: '2026-01-15T00:00:00.000Z' }
  const doc = await payload.create({
    collection,
    data: {
      _status: 'published',
      shortDescription: 'Courte description.',
      slug: `accent-${slug}`,
      title: slug,
      ...own,
      ...extra,
    } as never,
  })
  created.push({ collection, id: doc.id })
  return doc as { accentColor?: string | null; id: number }
}

/** What the site reads, with a visitor's rights. */
const live = async (collection: Collection, id: number, locale: 'en' | 'fr' = 'fr') =>
  (
    (await payload.findByID({ collection, id, locale, overrideAccess: false })) as {
      accentColor?: string | null
    }
  ).accentColor

const update = (collection: Collection, id: number, data: object, draft = false) =>
  payload.update({ collection, data: data as never, draft, id })

beforeAll(async () => {
  payload = await getPayload({ config })

  const { docs } = await payload.find({
    collection: 'categories',
    limit: 1,
    where: { group: { equals: 'journal' } },
  })
  categoryId = docs[0]!.id
})

afterAll(async () => {
  for (const { collection, id } of created) {
    await payload.delete({ collection, id })
  }
  await payload?.destroy()
})

describe.each(['projects', 'journal'] as const)('%s.accentColor', (collection) => {
  it('is an optional sidebar select of the palette', () => {
    const fields = payload.collections[collection].config.flattenedFields
    const field = fields.find(({ name }) => name === 'accentColor') as unknown as
      Record<string, unknown> | undefined

    expect(field).toMatchObject({ admin: { position: 'sidebar' }, type: 'select' })
    expect(field!.required).toBeFalsy()
    expect(field!.localized).toBeFalsy()
    expect((field!.options as { value: string }[]).map(({ value }) => value)).toEqual(
      palette.map(({ key }) => key),
    )
  })

  it('serves the published colour to visitors, in both languages', async () => {
    const doc = await create(collection, `${collection}-published`, { accentColor: 'crimson' })

    expect(await live(collection, doc.id, 'fr')).toBe('crimson')
    expect(await live(collection, doc.id, 'en')).toBe('crimson')
  })

  it('saves a document without a colour, and can be emptied again', async () => {
    const doc = await create(collection, `${collection}-empty`)

    expect(await live(collection, doc.id)).toBeNull()

    await update(collection, doc.id, { accentColor: 'gold' })
    expect(await live(collection, doc.id)).toBe('gold')

    await update(collection, doc.id, { accentColor: null })
    expect(await live(collection, doc.id)).toBeNull()
  })

  it('keeps the colour of a draft in the versions, away from the site', async () => {
    const doc = await create(collection, `${collection}-draft`, { accentColor: 'gold' })

    await update(collection, doc.id, { accentColor: 'blue' }, true)

    expect(await live(collection, doc.id)).toBe('gold')

    const editing = (await payload.findByID({ collection, draft: true, id: doc.id })) as {
      accentColor?: string | null
    }
    expect(editing.accentColor).toBe('blue')

    const { docs } = await payload.findVersions({
      collection,
      limit: 1,
      sort: '-updatedAt',
      where: { parent: { equals: doc.id } },
    })
    expect((docs[0]!.version as { accentColor?: string }).accentColor).toBe('blue')
  })

  // A free colour would break the contrast the palette is tested for.
  it.each(['#ff0000', 'not-a-colour'])('refuses %s', async (accentColor) => {
    const doc = await create(collection, `${collection}-invalid-${accentColor.replace('#', '')}`)

    await expect(update(collection, doc.id, { accentColor })).rejects.toMatchObject({
      data: { errors: [{ path: 'accentColor' }] },
      name: 'ValidationError',
    })
    expect(await live(collection, doc.id)).toBeNull()
  })
})

describe('the site colour in the settings', () => {
  it('says that a page can have its own colour', () => {
    const settings = payload.globals.config.find(({ slug }) => slug === 'settings')!
    const theme = settings.flattenedFields.find(({ name }) => name === 'theme')!
    const primary =
      'flattenedFields' in theme &&
      theme.flattenedFields.find(({ name }) => name === 'primaryColor')

    expect((primary as unknown as { admin: { description: string } }).admin.description).toContain(
      'sauf sur les pages qui ont leur propre couleur',
    )
  })
})
