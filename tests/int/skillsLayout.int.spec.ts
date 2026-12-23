import { getPayload, type Payload } from 'payload'
import { afterAll, beforeAll, describe, expect, it } from 'vitest'

import configPromise from '@/payload.config'

/**
 * The layout of the skills section, picked in the CMS. Nothing changes on the
 * site until another one than `classic` is published. The test database is
 * shared: the value found is put back in `afterAll`.
 */

const config = await configPromise

let payload: Payload
let before: unknown

const save = (layout: unknown, draft = false) =>
  payload.updateGlobal({
    slug: 'sections-content',
    data: { _status: draft ? 'draft' : 'published', skills: { layout } } as never,
    draft,
  })

/** What the site reads, with a visitor's rights. */
const live = async () =>
  (await payload.findGlobal({ slug: 'sections-content', overrideAccess: false })).skills?.layout

beforeAll(async () => {
  payload = await getPayload({ config })
  before = (await payload.findGlobal({ slug: 'sections-content' })).skills?.layout
})

afterAll(async () => {
  await save(before ?? 'classic')
  await payload?.destroy()
})

describe('sections-content.skills.layout', () => {
  it('offers the five layouts, the current one by default', () => {
    const global = payload.globals.config.find(({ slug }) => slug === 'sections-content')!
    const group = global.flattenedFields.find(({ name }) => name === 'skills')!
    const field = 'flattenedFields' in group && group.flattenedFields[0]

    expect(field).toMatchObject({ defaultValue: 'classic', name: 'layout', type: 'select' })
    expect(
      (field as unknown as { options: { value: string }[] }).options.map(({ value }) => value),
    ).toEqual(['classic', 'featured', 'tatami', 'constellation', 'cards'])
  })

  it.each(['featured', 'tatami', 'constellation', 'cards', 'classic'])(
    'saves %s and serves it to visitors',
    async (layout) => {
      await save(layout)

      expect(await live()).toBe(layout)
    },
  )

  it('keeps a draft away from the site', async () => {
    await save('classic')
    await save('tatami', true)

    expect(await live()).toBe('classic')
  })

  it('refuses a layout that does not exist', async () => {
    await expect(save('carousel')).rejects.toThrow()
  })
})
