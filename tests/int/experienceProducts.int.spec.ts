import { getPayload, type Payload } from 'payload'
import { afterAll, beforeAll, describe, expect, it } from 'vitest'

import { textToLexicalParagraphs } from '@/lib/richText'
import configPromise from '@/payload.config'

/**
 * The rules of the `products` array on experiences (plan 026). The schema and
 * drift specs only check that tables match the config, whatever it says: not
 * the required fields, the lengths, the links, the translated summary, nor
 * that a half-filled product can still be saved as a draft.
 */

const config = await configPromise

let payload: Payload
let companyId: number
const experienceIds: number[] = []

const product = { name: 'Praatje', summary: 'Résumé en français' }

const create = async (products: unknown[], status: 'draft' | 'published' = 'published') => {
  const doc = await payload.create({
    collection: 'experiences',
    data: {
      _status: status,
      company: companyId,
      description: textToLexicalParagraphs('Description.'),
      position: 'Products test',
      products,
      startDate: '2026-01-01T00:00:00.000Z',
    } as never,
    draft: status === 'draft',
    locale: 'fr',
  })

  experienceIds.push(doc.id)

  return doc as unknown as { id: number; products?: Record<string, unknown>[] }
}

const rejectedOn = (path: string) => ({
  data: { errors: expect.arrayContaining([expect.objectContaining({ path })]) },
})

beforeAll(async () => {
  payload = await getPayload({ config })

  const company = await payload.create({
    collection: 'companies',
    data: { name: 'Products test company' },
  })
  companyId = company.id
})

afterAll(async () => {
  for (const id of experienceIds) {
    await payload.delete({ collection: 'experiences', id, trash: true })
  }
  await payload.delete({ collection: 'companies', id: companyId })
  await payload?.destroy()
})

describe('experience products', () => {
  it.each([
    ['no name', 'name', { summary: 'Résumé' }],
    ['no summary', 'summary', { name: 'Mesh' }],
    ['a name over 40 characters', 'name', { ...product, name: 'a'.repeat(41) }],
    ['a summary over 90 characters', 'summary', { ...product, summary: 'a'.repeat(91) }],
    ['an App Store link without protocol', 'appStore', { ...product, appStore: 'exemple.com' }],
    ['a Google Play link without protocol', 'googlePlay', { ...product, googlePlay: 'a.com' }],
    ['a website without protocol', 'website', { ...product, website: 'exemple.com' }],
  ])('cannot be published with %s', async (_, field, value) => {
    await expect(create([value])).rejects.toMatchObject(rejectedOn(`products.0.${field}`))
  })

  it('accepts the longest name and summary, with no logo and no link', async () => {
    const doc = await create([{ name: 'a'.repeat(40), summary: 'b'.repeat(90) }])

    expect(doc.products).toHaveLength(1)
  })

  it('saves a draft with a product still missing its name and summary', async () => {
    const doc = await create([{ website: 'https://exemple.com' }], 'draft')

    expect(doc.products).toEqual([expect.objectContaining({ website: 'https://exemple.com' })])
  })

  it('keeps one summary per locale, and one name for both', async () => {
    const doc = await create([product])
    const [saved] = doc.products ?? []

    expect(saved).toBeDefined()

    await payload.update({
      collection: 'experiences',
      data: {
        _status: 'published',
        position: 'Products test',
        description: textToLexicalParagraphs('Description.'),
        products: [{ ...saved, summary: 'English summary' }],
      } as never,
      id: doc.id,
      locale: 'en',
    })

    const read = async (locale: 'en' | 'fr') => {
      const found = await payload.findByID({
        collection: 'experiences',
        fallbackLocale: false,
        id: doc.id,
        locale,
      })

      return (found as unknown as { products: unknown[] }).products
    }

    expect(await read('fr')).toEqual([expect.objectContaining(product)])
    expect(await read('en')).toEqual([
      expect.objectContaining({ name: 'Praatje', summary: 'English summary' }),
    ])
  })
})
