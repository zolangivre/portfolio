import { expect, test, type APIRequestContext, type APIResponse } from '@playwright/test'

import { loginAsEditor } from './api'
import {
  contactEmail,
  hero,
  journalEntries,
  privateJournalEntry,
  privateProject,
  profession,
  projects,
  siteDescription,
} from './fixtures'

/**
 * What an AI agent reads on the production build (plan 043): the home and the
 * 404 in Markdown when asked for, /llms.txt, and the Person's description.
 */

/** The e2e build's NEXT_PUBLIC_SITE_URL (.env.e2e). */
const origin = 'http://localhost:3100'

const browserAccept =
  'text/html,application/xhtml+xml,application/xml;q=0.9,image/avif,image/webp,*/*;q=0.8'

const [alpha] = projects

const markdown = (request: APIRequestContext, path: string, maxRedirects?: number) =>
  request.get(path, { headers: { accept: 'text/markdown' }, maxRedirects })

const expectMarkdown = (response: APIResponse, status = 200) => {
  expect(response.status()).toBe(status)
  expect(response.headers()['content-type']).toMatch(/^text\/markdown; *charset=utf-8$/i)
  expect(
    (response.headers().vary ?? '').split(',').map((value) => value.trim().toLowerCase()),
  ).toContain('accept')
}

const llms = async (request: APIRequestContext) => {
  const response = await request.get('/llms.txt', { maxRedirects: 0 })

  expect(response.status()).toBe(200)
  expect(response.headers()['content-type']).toMatch(/^text\/plain; *charset=utf-8$/i)

  return response.text()
}

for (const locale of ['fr', 'en'] as const) {
  test(`the ${locale} home answers in Markdown when asked to`, async ({ request }) => {
    const response = await markdown(request, `/${locale}`)
    expectMarkdown(response)

    const body = await response.text()
    expect(body).toMatch(/^# \S/)
    expect(body).toContain(profession[locale])
    expect(body).toContain(hero[locale])

    for (const project of projects) {
      expect(body).toContain(`[${project[locale]}](${origin}/${locale}/projects/${project.slug})`)
    }

    for (const entry of journalEntries) {
      expect(body).toContain(`[${entry[locale]}](${origin}/${locale}/journal/${entry.slug})`)
    }

    expect(body).toContain(contactEmail)
    expect(body).toContain(`${origin}/llms.txt`)
    expect(body).not.toContain(privateProject.slug)
    expect(body).not.toContain(privateJournalEntry.slug)
  })
}

test('a browser still gets the HTML pages', async ({ request }) => {
  // The Markdown answer first: it must not take the page's place in the cache.
  expectMarkdown(await markdown(request, '/fr'))

  for (const path of ['/fr', '/en']) {
    const response = await request.get(path, { headers: { accept: browserAccept } })

    expect(response.status()).toBe(200)
    expect(response.headers()['content-type']).toContain('text/html')
    expect(await response.text()).toContain('<html')
  }
})

test('the other pages stay HTML even when asked for Markdown', async ({ request }) => {
  for (const path of [
    '/fr/projects',
    `/fr/projects/${alpha.slug}`,
    '/en/journal',
    `/en/journal/${journalEntries[0].slug}`,
  ]) {
    const response = await markdown(request, path)

    expect(response.status(), path).toBe(200)
    expect(response.headers()['content-type'], path).toContain('text/html')
  }
})

test('an unknown URL answers 404 in Markdown', async ({ request }) => {
  const french = await markdown(request, '/fr/e2e-nimporte')
  expectMarkdown(french, 404)
  expect(await french.text()).toContain('# Cette page n’existe pas.')

  const english = await markdown(request, '/en/e2e/nimporte')
  expectMarkdown(english, 404)
  expect(await english.text()).toContain('# This page does not exist.')

  // Without a locale, it gets there through the usual redirect.
  const bare = await markdown(request, '/e2e-nimporte')
  expectMarkdown(bare, 404)
  expect(bare.url()).toBe(`${origin}/fr/e2e-nimporte`)

  const visitor = await request.get('/fr/e2e-nimporte', { headers: { accept: browserAccept } })
  expect(visitor.status()).toBe(404)
  expect(visitor.headers()['content-type']).toContain('text/html')

  // The internal address is not a page of its own.
  expect((await request.get('/markdown/fr')).status()).toBe(404)
})

test('a CMS redirect wins over the Markdown 404', async ({ request }) => {
  const admin = await loginAsEditor(request)
  const oldPath = '/fr/e2e-ancienne-page-agents'

  // Answered once as a 404 first, so the redirect has a cached answer to beat.
  expectMarkdown(await markdown(request, oldPath), 404)

  const redirect = await admin.create('redirects', {
    from: '/e2e-ancienne-page-agents',
    to: { type: 'custom', url: '/fr/journal' },
  })

  try {
    const response = await markdown(request, oldPath, 0)

    expect(response.status()).toBe(308)
    expect(new URL(response.headers().location!, origin).pathname).toBe('/fr/journal')
  } finally {
    await admin.remove('redirects', redirect.id)
  }

  expectMarkdown(await markdown(request, oldPath), 404)
})

test('/llms.txt presents the site in French', async ({ request }) => {
  const body = await llms(request)

  expect(body).toMatch(/^# \S/)
  expect(body).toContain(`> ${siteDescription.fr}`)
  expect(body).toContain(profession.fr)
  expect(body).toContain(`- Email : ${contactEmail}`)
  expect(body).toContain(`- Formulaire : ${origin}/fr#contact`)
  expect(body).toContain(`[${alpha.fr}](${origin}/fr/projects/${alpha.slug})`)
  expect(body).toContain(
    `[${journalEntries[0].fr}](${origin}/fr/journal/${journalEntries[0].slug})`,
  )
  expect(body).not.toContain(privateProject.slug)
  expect(body).not.toContain(privateJournalEntry.slug)
})

test('a save in the admin reaches the Markdown home and /llms.txt at once', async ({ request }) => {
  const admin = await loginAsEditor(request)
  const {
    docs: [project],
  } = await admin.find('projects', { slug: { equals: alpha.slug } })
  const edited = `${alpha.fr} (modifié)`

  // Both read once, so that there is something cached to refresh.
  const expectTitle = async (title: string) => {
    const link = `[${title}](${origin}/fr/projects/${alpha.slug})`
    const home = await markdown(request, '/fr')
    expectMarkdown(home)

    expect(await home.text()).toContain(link)
    expect(await llms(request)).toContain(link)
  }

  await expectTitle(alpha.fr)
  await admin.update('projects', project!.id, { title: edited })

  try {
    await expectTitle(edited)
  } finally {
    await admin.update('projects', project!.id, { title: alpha.fr })
    await expectTitle(alpha.fr)
  }
})

test('the Person is described in the language of the page', async ({ request }) => {
  for (const locale of ['fr', 'en'] as const) {
    const html = await (await request.get(`/${locale}`)).text()
    const person = [
      ...html.matchAll(/<script type="application\/ld\+json"[^>]*>([\s\S]*?)<\/script>/g),
    ]
      .flatMap((match) => JSON.parse(match[1]!.replaceAll('\\u003c', '<')) as unknown)
      .find((entry) => (entry as Record<string, unknown>)['@type'] === 'Person')

    expect(person).toMatchObject({ description: siteDescription[locale] })
  }
})
