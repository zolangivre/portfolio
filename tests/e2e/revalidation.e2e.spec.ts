import { expect, test } from '@playwright/test'

import { loginAsEditor } from './api'
import { journalEntries, projects } from './fixtures'
import { primaryNav } from './ui'

/**
 * A save in Payload has to reach the prerendered pages through the cache
 * tags — the chain src/lib/cache.ts describes. These edit through the REST
 * API, check the site follows, then put the content back.
 *
 * The hooks expire tags outright (src/hooks/revalidateSite.ts), so every
 * check below is made once, on the very first request after the save: an
 * editor reloading the page must see the edit, not the page from before it.
 */

const [alpha] = projects

test('editing a project updates its page on the next request', async ({ page, request }) => {
  const admin = await loginAsEditor(request)
  const {
    docs: [project],
  } = await admin.find('projects', { slug: { equals: alpha.slug } })

  // The heading's accessible name is the full title from the first byte of
  // HTML; the visible text is typed out after hydration.
  const expectTitle = async (locale: 'fr' | 'en', title: string) => {
    await page.goto(`/${locale}/projects/${alpha.slug}`)
    await expect(page.getByRole('heading', { level: 1 })).toHaveAccessibleName(title)
  }

  const edited = `${alpha.fr} (modifié)`

  await admin.update('projects', project!.id, { title: edited })

  try {
    await expectTitle('fr', edited)
    // Tags aren't locale-scoped, but the English title didn't change.
    await expectTitle('en', alpha.en)
    // The list of every project shows the same title.
    await page.goto('/fr/projects')
    await expect(page.getByRole('heading', { level: 3, name: edited, exact: true })).toBeVisible()
  } finally {
    await admin.update('projects', project!.id, { title: alpha.fr })
    await expectTitle('fr', alpha.fr)
  }
})

test('editing a journal entry updates the home page on the next request', async ({
  page,
  request,
}) => {
  const admin = await loginAsEditor(request)
  const [entry] = journalEntries
  const {
    docs: [doc],
  } = await admin.find('journal', { slug: { equals: entry.slug } })

  const expectPreviewed = async (locale: 'fr' | 'en', title: string) => {
    await page.goto(`/${locale}`)
    await expect(
      page.locator('#journal').getByRole('heading', { level: 3, name: title, exact: true }),
    ).toHaveCount(1)
  }

  const edited = `${entry.fr} (modifié)`

  await expectPreviewed('fr', entry.fr)
  await admin.update('journal', doc!.id, { title: edited })

  try {
    await expectPreviewed('fr', edited)
    await expectPreviewed('en', entry.en)
  } finally {
    await admin.update('journal', doc!.id, { title: entry.fr })
    await expectPreviewed('fr', entry.fr)
  }
})

test('turning sections off hides them everywhere at once', async ({ page, request }) => {
  const admin = await loginAsEditor(request)
  const status = async (path: string) => (await request.get(path)).status()
  const sitemap = async () => (await request.get('/sitemap.xml')).text()
  const headerLinks = async () => {
    await page.goto('/fr')
    return primaryNav(page).getByRole('link').allTextContents()
  }

  expect(await headerLinks()).toEqual(['Projets', 'Journal', 'Contact'])
  // The home page previews the journal.
  await expect(page.locator('#journal')).toHaveCount(1)

  // `journal` has its own header link and pages; `contact` is a homepage
  // section reached through a CMS-authored `#contact` link.
  await admin.updateGlobal('sections-visibility', { contact: false, journal: false })

  try {
    expect(await status('/fr/journal')).toBe(404)
    expect(await status(`/fr/journal/${journalEntries[0].slug}`)).toBe(404)
    expect(await sitemap()).not.toContain('/journal')
    expect(await headerLinks()).toEqual(['Projets'])
    await expect(page.locator('#contact')).toHaveCount(0)
    await expect(page.locator('#journal')).toHaveCount(0)
  } finally {
    await admin.updateGlobal('sections-visibility', { contact: true, journal: true })
    expect(await status('/fr/journal')).toBe(200)
    expect(await sitemap()).toContain('/fr/journal')
    expect(await headerLinks()).toEqual(['Projets', 'Journal', 'Contact'])
    await expect(page.locator('#journal')).toHaveCount(1)
  }
})

test('turning the projects off removes their page and their link', async ({ page, request }) => {
  const admin = await loginAsEditor(request)
  const status = async (path: string) => (await request.get(path)).status()
  const sitemap = async () => (await request.get('/sitemap.xml')).text()

  expect(await status('/fr/projects')).toBe(200)

  await admin.updateGlobal('sections-visibility', { projects: false })

  try {
    expect(await status('/fr/projects')).toBe(404)
    expect(await status('/en/projects')).toBe(404)
    expect(await sitemap()).not.toContain('/projects')

    await page.goto('/fr/journal')
    expect(await primaryNav(page).getByRole('link').allTextContents()).toEqual([
      'Journal',
      'Contact',
    ])
  } finally {
    await admin.updateGlobal('sections-visibility', { projects: true })
    expect(await status('/fr/projects')).toBe(200)
  }
})

test('reordering the home page moves its sections on the next request', async ({
  page,
  request,
}) => {
  const admin = await loginAsEditor(request)
  const savedOrder = async () => {
    const response = await request.get('/api/globals/sections-visibility')
    expect(response.ok()).toBe(true)

    return ((await response.json()) as { homeOrder?: string[] }).homeOrder
  }
  const defaultOrder = [
    'projects',
    'experience',
    'education',
    'skills',
    'about',
    'journal',
    'testimonials',
    'contact',
  ]
  const chosen = [
    'contact',
    'about',
    'projects',
    'experience',
    'education',
    'skills',
    'journal',
    'testimonials',
  ]
  const expectOrder = async (locale: 'fr' | 'en', order: string[]) => {
    await page.goto(`/${locale}`)
    const sections = page.locator(order.map((id) => `main section#${id}`).join(', '))

    await expect(sections).toHaveCount(order.length)
    expect(await sections.evaluateAll((found) => found.map((section) => section.id))).toEqual(order)
  }
  // The dots on the right only show on wide screens.
  const railLinks = () =>
    page.getByRole('navigation', { name: 'Index des sections' }).getByRole('link').allTextContents()
  const headerLinks = () => primaryNav(page).getByRole('link').allTextContents()

  await page.setViewportSize({ height: 900, width: 1600 })
  await expectOrder('fr', defaultOrder)
  const before = await savedOrder()

  await admin.updateGlobal('sections-visibility', { homeOrder: chosen })

  try {
    await expectOrder('fr', chosen)
    expect(await railLinks()).toEqual(['Contact', 'Projets', 'Journal'])
    // The menu keeps its own order; only the journal link finds a new place.
    expect(await headerLinks()).toEqual(['Projets', 'Contact', 'Journal'])
    await expectOrder('en', chosen)
  } finally {
    await admin.updateGlobal('sections-visibility', { homeOrder: before })
    expect(await savedOrder()).toEqual(before)
    await expectOrder('fr', defaultOrder)
    expect(await headerLinks()).toEqual(['Projets', 'Journal', 'Contact'])
  }
})
