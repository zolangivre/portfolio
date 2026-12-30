import { getPayload, type Payload } from 'payload'
import { afterAll, beforeAll, describe, expect, it, vi } from 'vitest'

import configPromise from '@/payload.config'

/**
 * The cursor effect picked in the settings: `none` is offered, saved and read
 * by a visitor, while `ring` stays the default. The test database is shared:
 * the value found is put back in `afterAll`.
 */

// Outside a Next request revalidateTag throws and the hooks swallow it.
vi.mock('next/cache', () => ({ revalidateTag: vi.fn() }))

const config = await configPromise

let payload: Payload
let before: unknown

const save = (cursorEffect: unknown, draft = false) =>
  payload.updateGlobal({
    slug: 'settings',
    data: { _status: draft ? 'draft' : 'published', theme: { cursorEffect } } as never,
    draft,
  })

/** What the site reads, with a visitor's rights. */
const live = async () =>
  (await payload.findGlobal({ slug: 'settings', overrideAccess: false })).theme?.cursorEffect

beforeAll(async () => {
  payload = await getPayload({ config })
  before = (await payload.findGlobal({ slug: 'settings' })).theme?.cursorEffect
})

afterAll(async () => {
  await save(before ?? 'ring')
  await payload?.destroy()
})

describe('settings.theme.cursorEffect', () => {
  it('offers « Aucun » as a third choice, the ring staying the default', () => {
    const global = payload.globals.config.find(({ slug }) => slug === 'settings')!
    const theme = global.flattenedFields.find(({ name }) => name === 'theme')!
    const field =
      'flattenedFields' in theme &&
      theme.flattenedFields.find(({ name }) => name === 'cursorEffect')
    const { defaultValue, options } = field as unknown as {
      defaultValue: string
      options: { label: string; value: string }[]
    }

    expect(defaultValue).toBe('ring')
    expect(options.map(({ value }) => value)).toEqual(['ring', 'trail', 'none'])
    expect(options[2]!.label).toBe('Aucun (le curseur normal)')
  })

  // A draft is written to the versions table, which has an enum of its own:
  // both have to accept the value.
  it('saves none as a draft, then publishes it to visitors', async () => {
    await save('ring')
    await save('none', true)

    const draft = await payload.findGlobal({ slug: 'settings', draft: true })

    expect(draft.theme?.cursorEffect).toBe('none')
    expect(await live()).toBe('ring')

    await save('none')

    expect(await live()).toBe('none')
  })
})
