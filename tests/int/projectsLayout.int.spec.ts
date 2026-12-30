import { getPayload, type Payload } from 'payload'
import { afterAll, beforeAll, describe, expect, it } from 'vitest'

import configPromise from '@/payload.config'

/**
 * The layout of the projects section, picked in the CMS. Nothing changes on the
 * site until the grid is published. The test database is shared: the value
 * found is put back in `afterAll`.
 */

const config = await configPromise

let payload: Payload
let before: unknown

const save = (layout: unknown, draft = false) =>
  payload.updateGlobal({
    slug: 'sections-content',
    data: { _status: draft ? 'draft' : 'published', projects: { layout } } as never,
    draft,
  })

/** What the site reads, with a visitor's rights. */
const live = async () => {
  const global = await payload.findGlobal({ slug: 'sections-content', overrideAccess: false })

  return (global.projects as { layout?: unknown } | undefined)?.layout
}

beforeAll(async () => {
  payload = await getPayload({ config })
  const global = await payload.findGlobal({ slug: 'sections-content' })
  before = (global.projects as { layout?: unknown } | undefined)?.layout
})

afterAll(async () => {
  await save(before ?? 'large')
  await payload?.destroy()
})

describe('sections-content.projects.layout', () => {
  const layoutField = () => {
    const global = payload.globals.config.find(({ slug }) => slug === 'sections-content')!
    const group = global.flattenedFields.find(({ name }) => name === 'projects')!

    return 'flattenedFields' in group ? group.flattenedFields[0] : undefined
  }

  it('is the first field of the projects group, large by default', () => {
    expect(layoutField()).toMatchObject({
      defaultValue: 'large',
      label: 'Affichage',
      name: 'layout',
      type: 'select',
    })
  })

  it('words the two layouts and what they apply to', () => {
    expect(layoutField()).toMatchObject({
      admin: {
        description:
          'Les projets « Mis en avant », ou les trois premiers si aucun n’est coché. Sans projet coché, c’est toujours la grille. Sur téléphone, les cartes se font défiler.',
      },
      options: [
        { label: 'Grandes cartes, une par ligne (l’affichage normal)', value: 'large' },
        { label: 'Grille, trois cartes par ligne', value: 'grid' },
      ],
    })
  })

  it.each(['grid', 'large'])('saves %s and serves it to visitors', async (layout) => {
    await save(layout)

    expect(await live()).toBe(layout)
  })

  it('keeps a draft away from the site', async () => {
    await save('large')
    await save('grid', true)

    expect(await live()).toBe('large')
  })

  it('refuses a layout that does not exist', async () => {
    await expect(save('carousel')).rejects.toThrow()
  })
})
