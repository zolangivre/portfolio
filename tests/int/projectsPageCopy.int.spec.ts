import { getPayload, type Payload } from 'payload'
import { afterAll, beforeAll, describe, expect, it } from 'vitest'

import configPromise from '@/payload.config'

/**
 * The heading of the /projects page, written in the CMS. Left empty, the site
 * keeps its dictionary texts. The test database is shared: the values found are
 * put back in `afterAll`.
 */

const config = await configPromise

type Locale = 'en' | 'fr'
type Copy = { description?: string | null; eyebrow?: string | null; title?: string | null }

const limits = [
  ['eyebrow', 40],
  ['title', 60],
  ['description', 200],
] as const
const empty = { description: null, eyebrow: null, title: null }

let payload: Payload
const before: Partial<Record<Locale, Copy>> = {}

const save = (locale: Locale, projectsPage: Copy) =>
  payload.updateGlobal({
    slug: 'sections-content',
    data: { _status: 'published', projectsPage } as never,
    locale,
  })

const group = (global: unknown): Copy => {
  const copy = (global as { projectsPage?: Copy }).projectsPage

  return {
    description: copy?.description ?? null,
    eyebrow: copy?.eyebrow ?? null,
    title: copy?.title ?? null,
  }
}

/** What the site reads, with a visitor's rights. */
const live = async (locale: Locale) =>
  group(await payload.findGlobal({ slug: 'sections-content', locale, overrideAccess: false }))

beforeAll(async () => {
  payload = await getPayload({ config })

  for (const locale of ['fr', 'en'] as const) {
    before[locale] = group(
      await payload.findGlobal({ slug: 'sections-content', fallbackLocale: false, locale }),
    )
  }
})

afterAll(async () => {
  await save('fr', before.fr ?? empty)
  await save('en', before.en ?? empty)
  await payload?.destroy()
})

describe('sections-content.projectsPage', () => {
  const sectionFields = () =>
    payload.globals.config.find(({ slug }) => slug === 'sections-content')!.flattenedFields

  const groupField = () => sectionFields().find(({ name }) => name === 'projectsPage')

  it('comes right after the projects group, with its own wording', () => {
    const names = sectionFields().map(({ name }) => name)

    expect(names[names.indexOf('projects') + 1]).toBe('projectsPage')
    expect(groupField()).toMatchObject({
      admin: {
        description:
          'En-tête de la page /projects. Un champ vide garde le texte par défaut du site. Remplissez les deux langues : vide en anglais, il reprend le français.',
      },
      label: 'Page de tous les projets',
      type: 'group',
    })
  })

  it('has three localized, optional fields without a default value', () => {
    const field = groupField()
    const fields = field && 'flattenedFields' in field ? field.flattenedFields : []

    expect(fields).toMatchObject([
      { label: 'Surtitre', localized: true, maxLength: 40, name: 'eyebrow', type: 'text' },
      { label: 'Titre', localized: true, maxLength: 60, name: 'title', type: 'text' },
      {
        label: 'Description',
        localized: true,
        maxLength: 200,
        name: 'description',
        type: 'textarea',
      },
    ])

    for (const entry of fields) {
      expect(entry).not.toHaveProperty('defaultValue')
      expect('required' in entry && entry.required, entry.name).toBeFalsy()
    }
  })

  it('saves and serves each language its own texts', async () => {
    const fr = { description: 'Intro saisie.', eyebrow: 'Surtitre saisi', title: 'Titre saisi' }
    const en = { description: 'Written intro.', eyebrow: 'Written kicker', title: 'Written title' }

    await save('fr', fr)
    await save('en', en)

    expect(await live('fr')).toStrictEqual(fr)
    expect(await live('en')).toStrictEqual(en)
  })

  it('serves the French text where English is left empty', async () => {
    const fr = { description: 'Intro saisie.', eyebrow: 'Surtitre saisi', title: 'Titre saisi' }

    await save('fr', fr)
    await save('en', { ...empty, title: 'Written title' })

    expect(await live('en')).toStrictEqual({ ...fr, title: 'Written title' })
  })

  // Empty is what lets the site fall back on its own texts.
  it('can be emptied again, leaving nothing in either language', async () => {
    await save('fr', { ...empty, title: 'Titre saisi' })
    await save('en', { ...empty, title: 'Written title' })
    expect((await live('fr')).title).toBe('Titre saisi')

    await save('fr', empty)
    await save('en', empty)

    expect(await live('fr')).toStrictEqual(empty)
    expect(await live('en')).toStrictEqual(empty)
  })

  it.each(limits)('limits %s to %i characters', async (name, max) => {
    await save('fr', { [name]: 'a'.repeat(max) })

    expect((await live('fr'))[name]).toBe('a'.repeat(max))
    await expect(save('fr', { [name]: 'a'.repeat(max + 1) })).rejects.toMatchObject({
      data: { errors: [expect.objectContaining({ path: `projectsPage.${name}` })] },
    })
  })
})
