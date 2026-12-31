import { getPayload, type Payload } from 'payload'
import { afterAll, beforeAll, describe, expect, it } from 'vitest'

import { textToLexicalParagraphs } from '@/lib/richText'
import configPromise from '@/payload.config'

/**
 * The rules of the `links` array on projects (plan 039). The schema and drift
 * specs only check that tables match the config, whatever it says: not the
 * required fields, the length, the addresses, the four-row ceiling, the
 * translated label, nor that a half-filled row can still be saved as a draft.
 */

const config = await configPromise

let payload: Payload
const projectIds: number[] = []
let created = 0

const link = { label: 'App Store', url: 'https://apps.apple.com/app/id1' }

const projectData = () => ({
  description: textToLexicalParagraphs('Description.'),
  shortDescription: 'En bref.',
  title: 'Links test',
})

type Doc = { id: number; links?: Record<string, unknown>[] }

const create = async (links: unknown[], status: 'draft' | 'published' = 'published') => {
  created += 1

  const doc = await payload.create({
    collection: 'projects',
    data: {
      ...projectData(),
      _status: status,
      links,
      slug: `links-test-${created}`,
    } as never,
    draft: status === 'draft',
    locale: 'fr',
  })

  projectIds.push(doc.id)

  return doc as unknown as Doc
}

const read = async (id: number, locale: 'en' | 'fr', fallbackLocale?: false) => {
  const found = await payload.findByID({
    collection: 'projects',
    fallbackLocale,
    id,
    locale,
  })

  return (found as unknown as Doc).links
}

const rejectedOn = (path: string) => ({
  data: { errors: expect.arrayContaining([expect.objectContaining({ path })]) },
})

beforeAll(async () => {
  payload = await getPayload({ config })
})

afterAll(async () => {
  for (const id of projectIds) {
    await payload.delete({ collection: 'projects', id, trash: true })
  }
  await payload?.destroy()
})

describe('project links', () => {
  it.each([
    ['no label', 'label', { url: link.url }],
    ['no address', 'url', { label: link.label }],
    ['an empty address', 'url', { ...link, url: '' }],
    ['a label over 30 characters', 'label', { ...link, label: 'a'.repeat(31) }],
    ['an address without protocol', 'url', { ...link, url: 'exemple.com' }],
    ['a javascript: address', 'url', { ...link, url: 'javascript:alert(1)' }],
  ])('cannot be published with %s', async (_, field, value) => {
    await expect(create([value])).rejects.toMatchObject(rejectedOn(`links.0.${field}`))
  })

  it('cannot be more than four', async () => {
    await expect(create(Array.from({ length: 5 }, () => link))).rejects.toMatchObject(
      rejectedOn('links'),
    )
  })

  it('accepts four of them, with the longest label, in the order given', async () => {
    const links = ['a', 'b', 'c', 'd'].map((letter) => ({
      label: letter.repeat(30),
      url: `https://exemple.com/${letter}`,
    }))

    const doc = await create(links)

    expect(await read(doc.id, 'fr')).toEqual(links.map((value) => expect.objectContaining(value)))
  })

  it('saves a draft with rows still missing their label or address', async () => {
    const doc = await create([{ url: link.url }, { label: 'Figma' }], 'draft')

    expect(doc.links).toEqual([
      expect.objectContaining({ url: link.url }),
      expect.objectContaining({ label: 'Figma' }),
    ])
  })

  it('takes the French label in English while the English one is empty', async () => {
    const doc = await create([{ label: 'Maquette', url: link.url }])

    expect(await read(doc.id, 'en')).toEqual([
      expect.objectContaining({ label: 'Maquette', url: link.url }),
    ])
  })

  it('keeps one label per locale, and one address for both', async () => {
    const doc = await create([{ label: 'Maquette', url: link.url }])
    const [saved] = doc.links ?? []

    expect(saved).toBeDefined()

    await payload.update({
      collection: 'projects',
      data: {
        ...projectData(),
        _status: 'published',
        links: [{ ...saved, label: 'Mockup' }],
      } as never,
      id: doc.id,
      locale: 'en',
    })

    expect(await read(doc.id, 'fr', false)).toEqual([
      expect.objectContaining({ label: 'Maquette', url: link.url }),
    ])
    expect(await read(doc.id, 'en', false)).toEqual([
      expect.objectContaining({ label: 'Mockup', url: link.url }),
    ])
  })
})
