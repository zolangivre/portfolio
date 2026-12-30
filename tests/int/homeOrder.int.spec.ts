import { getPayload, handleEndpoints, type Field, type Payload } from 'payload'
import { afterAll, beforeAll, describe, expect, it, vi } from 'vitest'

import { sectionLabels } from '@/lib/adminLabels'
import configPromise from '@/payload.config'

/**
 * The order of the home page's sections, chosen in `sections-visibility`: the
 * field, what a visitor reads once it is saved, and that a draft changes
 * nothing. The global is put back to what it held in `afterAll`.
 */

// Outside a Next request revalidateTag throws and the hooks swallow it.
vi.mock('next/cache', () => ({ revalidateTag: vi.fn() }))

const config = await configPromise

const DEFAULT = [
  'projects',
  'experience',
  'education',
  'skills',
  'about',
  'journal',
  'testimonials',
  'contact',
] as const

const PUBLISHED = [...DEFAULT].reverse()
const DRAFT = ['about', ...DEFAULT.filter((key) => key !== 'about')]

type Order = { homeOrder?: string[] | null }

let payload: Payload
let before: Order

const global = () => config.globals.find(({ slug }) => slug === 'sections-visibility')!

const homeOrderField = () =>
  global().fields.find((field) => 'name' in field && field.name === 'homeOrder') as
    Extract<Field, { type: 'select' }> | undefined

const read = async (overrideAccess: boolean) =>
  (
    (await payload.findGlobal({
      overrideAccess,
      slug: 'sections-visibility',
    })) as unknown as Order
  ).homeOrder

const readRest = async () => {
  const response = await handleEndpoints({
    config,
    request: new Request('http://localhost:3000/api/globals/sections-visibility'),
  })

  expect(response.status).toBe(200)

  return ((await response.json()) as Order).homeOrder
}

const save = (homeOrder: readonly string[], draft = false) =>
  payload.updateGlobal({
    slug: 'sections-visibility',
    data: { homeOrder, ...(draft ? {} : { _status: 'published' }) } as never,
    draft,
  })

beforeAll(async () => {
  payload = await getPayload({ config })
  before = (await payload.findGlobal({ slug: 'sections-visibility' })) as unknown as Order
})

afterAll(async () => {
  await payload.updateGlobal({
    slug: 'sections-visibility',
    data: { homeOrder: before?.homeOrder ?? [...DEFAULT], _status: 'published' } as never,
  })
  await payload?.destroy()
})

describe('the homeOrder field', () => {
  it('is a sortable list of the eight movable sections, in the default order', () => {
    const field = homeOrderField()

    expect(field).toMatchObject({
      admin: { isClearable: false, isSortable: true },
      defaultValue: [...DEFAULT],
      hasMany: true,
      label: 'Ordre sur la page d’accueil',
      type: 'select',
    })
    expect(field!.options).toEqual(
      DEFAULT.map((value) => expect.objectContaining({ label: sectionLabels[value], value })),
    )
  })

  it('tells the editor how it works', () => {
    expect(homeOrderField()?.admin?.description).toBe(
      'Glissez les étiquettes. La bannière reste toujours en haut. Une section retirée de la liste passe à la fin : pour la masquer, décochez-la plus bas.',
    )
  })

  it('comes above the checkboxes, in a global named after both', () => {
    expect(global().fields[0]).toMatchObject({ name: 'homeOrder' })
    expect(global().label).toBe('Ordre et visibilité des sections')
    expect(global().admin?.description).toMatch(/ordre/i)
  })
})

describe('a saved order', () => {
  beforeAll(async () => {
    await save(PUBLISHED)
  })

  it('is what the site and an anonymous visitor read', async () => {
    expect(await read(true)).toEqual(PUBLISHED)
    expect(await read(false)).toEqual(PUBLISHED)
    expect(await readRest()).toEqual(PUBLISHED)
  })

  it('does not change while another order is only a draft', async () => {
    await save(DRAFT, true)

    const draft = (await payload.findGlobal({
      draft: true,
      slug: 'sections-visibility',
    })) as unknown as Order

    expect(draft.homeOrder).toEqual(DRAFT)
    expect(await read(true)).toEqual(PUBLISHED)
    expect(await read(false)).toEqual(PUBLISHED)
    expect(await readRest()).toEqual(PUBLISHED)
  })
})
