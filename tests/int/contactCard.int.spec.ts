import { getPayload, type Payload } from 'payload'
import { afterAll, beforeAll, describe, expect, it } from 'vitest'

import configPromise from '@/payload.config'

/**
 * The city of the contact card: one localized field on the contact global.
 * The availability and the CV of that card stay on the hero, whose admin says
 * so. The test database is shared: the city is emptied again in `afterAll`.
 */

const config = await configPromise

let payload: Payload

const save = (location: string | null, locale: 'en' | 'fr') =>
  payload.updateGlobal({
    slug: 'contact',
    data: { _status: 'published', location } as never,
    locale,
  })

/** What the site reads, with a visitor's rights. */
const live = async (locale: 'en' | 'fr') =>
  (
    (await payload.findGlobal({
      slug: 'contact',
      fallbackLocale: false,
      locale,
      overrideAccess: false,
    })) as unknown as { location?: string | null }
  ).location

const field = (slug: string, ...path: string[]) => {
  let fields = payload.globals.config.find((global) => global.slug === slug)!.flattenedFields
  let found: (typeof fields)[number] | undefined

  for (const name of path) {
    found = fields.find((candidate) => candidate.name === name)
    fields = found && 'flattenedFields' in found ? found.flattenedFields : []
  }

  return found as unknown as Record<string, unknown> & {
    admin?: { description?: string }
  }
}

beforeAll(async () => {
  payload = await getPayload({ config })
})

afterAll(async () => {
  await save(null, 'fr')
  await save(null, 'en')
  await payload?.destroy()
})

describe('contact.location', () => {
  it('is a localized text of 60 characters at most, with no default', () => {
    const location = field('contact', 'location')

    expect(location).toMatchObject({
      label: 'Localisation',
      localized: true,
      maxLength: 60,
      type: 'text',
    })
    expect(location.defaultValue).toBeUndefined()
    expect(location.admin?.description).toContain('carte de contact')
  })

  it('keeps one city per language and serves it to visitors', async () => {
    await save('Montpellier, mobile en France', 'fr')
    await save('Montpellier, open to relocation', 'en')

    expect(await live('fr')).toBe('Montpellier, mobile en France')
    expect(await live('en')).toBe('Montpellier, open to relocation')
  })

  it('takes 60 characters and refuses 61', async () => {
    await save('a'.repeat(60), 'fr')

    expect(await live('fr')).toBe('a'.repeat(60))
    await expect(save('a'.repeat(61), 'fr')).rejects.toThrow()
  })
})

describe('hero fields the contact card also shows', () => {
  it.each(['availability', 'resumeCta'])('%s says so in the admin', (name) => {
    expect(field('hero', name).admin?.description).toMatch(/contact/i)
  })
})
