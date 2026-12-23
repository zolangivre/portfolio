import { getPayload, type Payload } from 'payload'
import { afterAll, beforeAll, describe, expect, it } from 'vitest'

import configPromise from '@/payload.config'

/**
 * The `featured` checkbox on skills (plan 027). The schema and drift specs
 * only check that tables match the config, whatever it says: not that the box
 * exists, is unticked by default, or keeps its value.
 */

const config = await configPromise

let payload: Payload
let categoryId: number
const skillIds: number[] = []

const create = async (data: Record<string, unknown>) => {
  const doc = await payload.create({
    collection: 'skills',
    data: { category: categoryId, name: 'Featured test', ...data } as never,
  })

  skillIds.push(doc.id)

  return doc as unknown as { featured?: boolean | null; id: number }
}

const read = async (id: number) =>
  (await payload.findByID({ collection: 'skills', id })) as unknown as {
    featured?: boolean | null
  }

beforeAll(async () => {
  payload = await getPayload({ config })

  const category = await payload.create({
    collection: 'categories',
    data: { group: 'tech', name: 'Featured test', slug: 'featured-test' },
  })
  categoryId = category.id
})

afterAll(async () => {
  for (const id of skillIds) {
    await payload.delete({ collection: 'skills', id, trash: true })
  }
  await payload.delete({ collection: 'categories', id: categoryId, trash: true })
  await payload?.destroy()
})

describe('skills.featured', () => {
  it('is false for a skill saved without it', async () => {
    const doc = await create({})

    expect((await read(doc.id)).featured).toBe(false)
  })

  it('keeps the value it is given, and can be unticked', async () => {
    const doc = await create({ featured: true })

    expect((await read(doc.id)).featured).toBe(true)

    await payload.update({ collection: 'skills', data: { featured: false } as never, id: doc.id })

    expect((await read(doc.id)).featured).toBe(false)
  })

  it('is read by an anonymous visitor, and can be filtered on', async () => {
    const doc = await create({ featured: true })

    const { docs } = await payload.find({
      collection: 'skills',
      overrideAccess: false,
      pagination: false,
      where: { and: [{ category: { equals: categoryId } }, { featured: { equals: true } }] },
    })

    expect(docs).toEqual([expect.objectContaining({ featured: true, id: doc.id })])
  })

  it('is a labelled checkbox, listed in the columns of the admin', () => {
    const { admin, flattenedFields } = payload.collections.skills.config

    expect(flattenedFields.find((field) => field.name === 'featured')).toMatchObject({
      admin: {
        description:
          'Mise en avant dans la section, sauf avec l’affichage « Tuiles par catégorie ». Choisissez-en 6 à 8.',
      },
      defaultValue: false,
      label: 'Compétence principale',
      type: 'checkbox',
    })
    expect(admin.defaultColumns).toContain('featured')
  })
})
