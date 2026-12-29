import { expect, type APIRequestContext } from '@playwright/test'

import { textToLexicalParagraphs } from '../../src/lib/richText'
import { editor, media, projects } from './fixtures'

/**
 * Edits go through the REST API, as the admin panel's would: that runs the
 * afterChange hooks inside a Next request, which is the only place
 * revalidateTag can reach the cache. A Local API call from the test process
 * would change the database and leave every page stale.
 */
export async function loginAsEditor(request: APIRequestContext) {
  const response = await request.post('/api/users/login', { data: editor })
  expect(response.ok(), await response.text()).toBe(true)

  const { token } = (await response.json()) as { token: string }
  const headers = { Authorization: `JWT ${token}` }

  return {
    async create(collection: string, data: object, locale = 'fr') {
      const response = await request.post(`/api/${collection}?locale=${locale}`, {
        data,
        headers,
      })
      expect(response.ok(), await response.text()).toBe(true)

      return ((await response.json()) as { doc: { id: number } }).doc
    },

    /** Permanent delete, trash included: leaves nothing behind a test. */
    async remove(collection: string, id: number) {
      const response = await request.delete(`/api/${collection}/${id}?trash=true`, { headers })
      expect(response.ok() || response.status() === 404, await response.text()).toBe(true)
    },

    async find(collection: string, where: Record<string, unknown>) {
      const params = new URLSearchParams({ depth: '0' })
      for (const [field, condition] of Object.entries(where)) {
        for (const [operator, value] of Object.entries(condition as Record<string, string>)) {
          params.set(`where[${field}][${operator}]`, value)
        }
      }

      const response = await request.get(`/api/${collection}?${params}`, { headers })
      expect(response.ok(), await response.text()).toBe(true)

      return (await response.json()) as { docs: { id: number }[]; totalDocs: number }
    },

    async update(collection: string, id: number, data: object, locale = 'fr') {
      const response = await request.patch(`/api/${collection}/${id}?locale=${locale}`, {
        data,
        headers,
      })
      expect(response.ok(), await response.text()).toBe(true)
    },

    async updateGlobal(slug: string, data: object) {
      const response = await request.post(`/api/globals/${slug}`, { data, headers })
      expect(response.ok(), await response.text()).toBe(true)
    },
  }
}

/** An experience long enough to fold at every width; resolves to what removes it. */
export async function longExperience(request: APIRequestContext) {
  const admin = await loginAsEditor(request)
  const paragraph = 'E2E experience, told at length. '.repeat(20)
  const company = await admin.create('companies', { name: 'E2E company' })
  const experience = await admin.create('experiences', {
    _status: 'published',
    company: company.id,
    description: textToLexicalParagraphs(Array(8).fill(paragraph).join('\n\n')),
    position: 'E2E position',
    startDate: '2025-01-01T00:00:00.000Z',
  })

  return async () => {
    await admin.remove('experiences', experience.id)
    await admin.remove('companies', company.id)
  }
}

/** A testimonial cut at six lines at every width; resolves to what removes it. */
export async function longTestimonial(request: APIRequestContext) {
  const admin = await loginAsEditor(request)
  const testimonial = await admin.create('testimonials', {
    author: 'E2E client',
    quote: 'E2E testimonial, told at length. '.repeat(20).trim(),
  })

  return () => admin.remove('testimonials', testimonial.id)
}

/**
 * Gives the first project, which has a mockup, a cover: its page then shows it
 * as a logo next to the title. No seeded project has both. Resolves to what
 * takes the cover off again.
 */
export async function projectLogo(request: APIRequestContext) {
  const admin = await loginAsEditor(request)
  const {
    docs: [project],
  } = await admin.find('projects', { slug: { equals: projects[0]!.slug } })
  const {
    docs: [cover],
  } = await admin.find('media', { alt: { equals: media.cover } })

  await admin.update('projects', project!.id, { coverImage: cover!.id })

  return () => admin.update('projects', project!.id, { coverImage: null })
}
