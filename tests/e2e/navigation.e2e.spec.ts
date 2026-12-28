import { expect, test, type Page } from '@playwright/test'

import { hero, journalEntries, privateJournalEntry, privateProject, projects } from './fixtures'
import { openMenuIfCollapsed, primaryNav } from './ui'

const [alpha, beta, gamma] = projects

test.describe('locale detection', () => {
  test.describe('French browser', () => {
    test.use({ locale: 'fr-FR' })

    test('lands on the French homepage', async ({ page }) => {
      await page.goto('/')

      await expect(page).toHaveURL(/\/fr$/)
      await expect(page.locator('h1').first()).toHaveText(hero.fr)
    })
  })

  test.describe('English browser', () => {
    test.use({ locale: 'en-US' })

    test('lands on the English homepage', async ({ page }) => {
      await page.goto('/')

      await expect(page).toHaveURL(/\/en$/)
      await expect(page.locator('h1').first()).toHaveText(hero.en)
    })

    test('keeps the rest of the path when adding the locale', async ({ page }) => {
      await page.goto(`/projects/${alpha.slug}`)

      await expect(page).toHaveURL(`/en/projects/${alpha.slug}`)
    })
  })
})

test('the language switcher keeps the current page', async ({ page }) => {
  await page.goto(`/fr/projects/${alpha.slug}`)
  await expect(page.locator('h1').first()).toHaveText(alpha.fr)

  await openMenuIfCollapsed(page)
  await page
    .getByRole('group', { name: 'Changer de langue' })
    .getByRole('link', { name: 'EN, English' })
    .click()

  await expect(page).toHaveURL(`/en/projects/${alpha.slug}`)
  await expect(page.locator('h1').first()).toHaveText(alpha.en)
})

test('a visitor can go from the homepage through the projects and back', async ({ page }) => {
  await page.goto('/fr')

  await page.locator('#projects').getByRole('link', { name: alpha.fr }).first().click()
  await expect(page).toHaveURL(`/fr/projects/${alpha.slug}`)
  await expect(page.locator('h1').first()).toHaveText(alpha.fr)

  const adjacent = page.getByRole('navigation', { name: 'Navigation entre les projets' })

  await adjacent.getByRole('link', { name: new RegExp(beta.fr) }).click()
  await expect(page).toHaveURL(`/fr/projects/${beta.slug}`)

  await adjacent.getByRole('link', { name: new RegExp(alpha.fr) }).click()
  await expect(page).toHaveURL(`/fr/projects/${alpha.slug}`)

  // Back to this project's own card, which its media morphs back into.
  await page.getByRole('link', { name: '← Retour aux projets' }).click()
  await expect(page).toHaveURL(`/fr/projects#project-${alpha.slug}`)
  await expect(page.locator(`#project-${alpha.slug}`)).toBeInViewport()
})

test('« back to projects » lands on a card further down the list', async ({ page }) => {
  await page.goto(`/fr/projects/${gamma.slug}`)
  await page.getByRole('link', { name: '← Retour aux projets' }).click()

  await expect(page).toHaveURL(`/fr/projects#project-${gamma.slug}`)
  await expect(page.locator(`#project-${gamma.slug}`)).toBeInViewport()
})

test('the home page leads to every project', async ({ page }) => {
  await page.goto('/fr')

  await page.locator('#projects').getByRole('link', { name: 'Voir tous les projets →' }).click()

  await expect(page).toHaveURL('/fr/projects')
  await expect(page.getByRole('heading', { level: 1, name: 'Tous les projets' })).toBeVisible()
  for (const project of projects) {
    await expect(page.getByRole('heading', { level: 3, name: project.fr })).toBeVisible()
  }
  await expect(page.getByRole('heading', { name: privateProject.fr })).toHaveCount(0)
})

/**
 * Section links point at anchors that only exist on the homepage. From any
 * other page, the click has to navigate there and then scroll to the section
 * once it has rendered — the job of HashScrollHandler, RouteScrollManager and
 * pendingScrollHash, written around a race with the router's own hash
 * handling. Nothing short of a browser can check it.
 */
test.describe('section links in the header', () => {
  const followNavLink = async (page: Page, from: string, label: string) => {
    await page.goto(from)
    await openMenuIfCollapsed(page)
    await primaryNav(page).getByRole('link', { name: label, exact: true }).click()
  }

  test('reach their section from another page', async ({ page }) => {
    await followNavLink(page, '/fr/journal', 'Contact')

    await expect(page).toHaveURL('/fr#contact')
    await expect(page.locator('#contact')).toBeInViewport()
  })

  test('reach their section from a project page', async ({ page }) => {
    await followNavLink(page, `/fr/projects/${alpha.slug}`, 'Contact')

    await expect(page).toHaveURL('/fr#contact')
    await expect(page.locator('#contact')).toBeInViewport()
  })

  test('scroll to their section on the homepage itself', async ({ page }) => {
    await followNavLink(page, '/fr', 'Contact')

    await expect(page).toHaveURL('/fr#contact')
    await expect(page.locator('#contact')).toBeInViewport()
  })
})

/**
 * « Projets » is the one link that adapts: the section on the home page, the
 * /projects page from anywhere else.
 */
test.describe('the projects link of the header', () => {
  const projectsLink = (page: Page) =>
    primaryNav(page).getByRole('link', { name: 'Projets', exact: true })

  test('scrolls to the section on the home page', async ({ page }) => {
    await page.goto('/fr')
    await openMenuIfCollapsed(page)
    await projectsLink(page).click()

    await expect(page).toHaveURL('/fr#projects')
    await expect(page.locator('#projects')).toBeInViewport()
  })

  test('leads to the projects page from the journal', async ({ page }) => {
    await page.goto('/fr/journal')
    await openMenuIfCollapsed(page)
    await expect(projectsLink(page)).not.toHaveAttribute('aria-current')
    await projectsLink(page).click()

    await expect(page).toHaveURL('/fr/projects')
    await expect(page.getByRole('heading', { level: 1, name: 'Tous les projets' })).toBeVisible()
  })

  for (const path of ['/fr/projects', `/fr/projects/${alpha.slug}`]) {
    test(`is the current page on ${path}`, async ({ page }) => {
      await page.goto(path)
      await openMenuIfCollapsed(page)

      await expect(projectsLink(page)).toHaveAttribute('href', '/fr/projects')
      await expect(projectsLink(page)).toHaveAttribute('aria-current', 'page')
    })
  }

  // Right before hydration: the address must not be fixed up in the browser.
  test('has the right address in the served HTML', async ({ request }) => {
    for (const [path, href] of [
      ['/fr', '/fr#projects'],
      ['/fr/journal', '/fr/projects'],
      [`/en/projects/${alpha.slug}`, '/en/projects'],
    ]) {
      const html = await (await request.get(path!)).text()
      const header = html.slice(html.indexOf('<header'), html.indexOf('</header>'))

      expect(header, path).toContain(`href="${href}"`)
    }
  })
})

test.describe('the journal link of the header', () => {
  const journalLink = (page: Page) =>
    primaryNav(page).getByRole('link', { name: 'Journal', exact: true })

  test('scrolls to its section on the home page, and is underlined there', async ({ page }) => {
    await page.goto('/fr')
    await openMenuIfCollapsed(page)
    await journalLink(page).click()

    await expect(page).toHaveURL('/fr#journal')
    await expect(page.locator('#journal')).toBeInViewport()
    // The attribute, not the role: the closed drawer hides its links on phones.
    await expect(page.locator('.site-header .site-nav a[aria-current]')).toHaveText('Journal')
  })

  test('leads to the journal from a project page', async ({ page }) => {
    await page.goto(`/fr/projects/${alpha.slug}`)
    await openMenuIfCollapsed(page)
    await journalLink(page).click()

    await expect(page).toHaveURL('/fr/journal')
    await openMenuIfCollapsed(page)
    await expect(journalLink(page)).toHaveAttribute('aria-current', 'page')
  })
})

test('a new page opens at its top, not where the last one was scrolled', async ({ page }) => {
  await page.goto('/fr')
  await page.locator('#projects').getByRole('link', { name: gamma.fr }).first().click()

  await expect(page).toHaveURL(`/fr/projects/${gamma.slug}`)
  await expect(page.locator('h1').first()).toBeInViewport()
  expect(await page.evaluate(() => window.scrollY)).toBeLessThan(50)
})

test.describe('pages that must not exist', () => {
  for (const path of [
    `/fr/projects/${privateProject.slug}`,
    `/en/projects/${privateProject.slug}`,
    '/fr/projects/does-not-exist',
    `/fr/journal/${privateJournalEntry.slug}`,
    '/fr/journal/does-not-exist',
    '/fr/nothing/here',
    '/de',
  ]) {
    test(`${path} answers 404`, async ({ page }) => {
      const response = await page.goto(path)

      expect(response?.status()).toBe(404)
    })
  }

  // Unmatched URLs used to get Next's bare default 404; the [...rest]
  // catch-all routes them to the site's own page, inside the site layout.
  test('an unknown URL shows the site 404, not the framework one', async ({ page }) => {
    await page.goto('/en/nothing/here')

    await expect(page.getByRole('heading', { level: 1 })).toHaveText('This page does not exist.')
    await expect(page.getByRole('link', { name: 'Back to home' })).toHaveAttribute('href', '/en')
    await expect(page.locator('.site-header')).toBeVisible()
  })
})

test('the sitemap lists public pages only', async ({ request }) => {
  const sitemap = await (await request.get('/sitemap.xml')).text()

  for (const locale of ['fr', 'en']) {
    expect(sitemap).toContain(`<loc>http://localhost:3100/${locale}/projects</loc>`)
    expect(sitemap).toContain(`http://localhost:3100/${locale}/projects/${alpha.slug}`)
    expect(sitemap).toContain(`http://localhost:3100/${locale}/journal/${journalEntries[0].slug}`)
  }
  expect(sitemap).not.toContain(privateProject.slug)
  expect(sitemap).not.toContain(privateJournalEntry.slug)
})

test('share images render', async ({ page, request }) => {
  for (const path of [
    '/fr',
    '/fr/projects',
    `/fr/projects/${alpha.slug}`,
    `/fr/journal/${journalEntries[0].slug}`,
  ]) {
    await page.goto(path)

    const image = await page.locator('meta[property="og:image"]').first().getAttribute('content')
    expect(image, path).toBeTruthy()

    const response = await request.get(image!)
    expect(response.status(), image!).toBe(200)
    expect(response.headers()['content-type'], image!).toBe('image/png')
  }
})
