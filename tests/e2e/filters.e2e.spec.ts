import { expect, test, type Locator, type Page } from '@playwright/test'

import {
  journalBodyMarker,
  journalEntries,
  media,
  mediaEn,
  privateJournalEntry,
  projects,
} from './fixtures'

const expectPressed = async (group: Locator, name: string) => {
  for (const button of await group.getByRole('button').all()) {
    const label = (await button.textContent())?.trim()
    await expect(button, label).toHaveAttribute('aria-pressed', String(label === name))
  }
}

const expectListed = async (page: Page, visible: string[], hidden: string[]) => {
  for (const title of visible) {
    await expect(page.getByRole('heading', { name: title })).toBeVisible()
  }
  for (const title of hidden) {
    await expect(page.getByRole('heading', { name: title })).toHaveCount(0)
  }
}

test('the journal filters entries by category', async ({ page }) => {
  await page.goto('/fr/journal')

  const filter = page.getByRole('group', { name: 'Filtrer les entrées par catégorie' })
  const [first, second] = journalEntries

  await expectPressed(filter, 'Tout')

  await filter.getByRole('button', { name: second.categoryName }).click()
  await expectPressed(filter, second.categoryName)
  await expectListed(page, [second.fr], [first.fr, privateJournalEntry.fr])

  await filter.getByRole('button', { name: first.categoryName }).click()
  // The private entry shares this category and must still stay out.
  await expectListed(page, [first.fr], [second.fr, privateJournalEntry.fr])

  await filter.getByRole('button', { name: 'Tout' }).click()
  await expectListed(page, [first.fr, second.fr], [privateJournalEntry.fr])
})

// The cards are filtered in the browser: what the page hands them is in its
// HTML, so an entry's whole text must not be part of it. The home page shows
// the same cards, as a preview.
test('the journal list and the home page do not send the body of the entries', async ({
  request,
}) => {
  const [entry] = journalEntries

  // The marker is really in the database: the entry's own page shows it.
  const own = await request.get(`/fr/journal/${entry.slug}`)
  expect(own.status()).toBe(200)
  expect(await own.text()).toContain(journalBodyMarker)

  for (const [locale, title] of [
    ['fr', entry.fr],
    ['en', entry.en],
  ]) {
    for (const path of [`/${locale}/journal`, `/${locale}`]) {
      const response = await request.get(path)
      expect(response.status(), path).toBe(200)

      const html = await response.text()
      expect(html, path).toContain(`${title} — short description.`)
      expect(html, path).not.toContain(journalBodyMarker)
    }
  }
})

// Same for the projects: the cards are rendered by the server, so neither a
// project's full description nor its gallery is part of the list's HTML.
test('the projects list does not send the descriptions nor the galleries', async ({ request }) => {
  const [project] = projects

  for (const locale of ['fr', 'en'] as const) {
    const title = project[locale]
    const description = `${title} — description.`

    // Both are really there: the project's own page shows them.
    const own = await (await request.get(`/${locale}/projects/${project.slug}`)).text()
    expect(own).toContain(description)
    expect(own).toContain(media.galleryFirst)

    const response = await request.get(`/${locale}/projects`)
    expect(response.status()).toBe(200)

    const html = await response.text()
    expect(html).toContain(`${title} — short description.`)
    expect(html).not.toContain(description)
    expect(html).not.toContain(media.galleryFirst)
    expect(html).not.toContain(media.gallerySecond)
    expect(html).not.toContain(mediaEn.gallerySecond)
  }
})
