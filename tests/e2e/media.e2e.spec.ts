import { expect, test, type Page } from '@playwright/test'

import { journalEntries, media, mediaEn, projects } from './fixtures'
import { hiddenInHero } from './ui'

/**
 * The seeded uploads as a visitor gets them (plan 019). The e2e server has no
 * R2, so every file goes through /api/<collection>/file/<name>.
 */

const heroPhoto = (page: Page) => page.locator('.hero-photo img')

const galleryProject = projects[0]!.slug

const tile = (page: Page, name: string) => page.getByRole('button', { exact: true, name })

test('the hero photo loads first, with its smaller copies', async ({ page }) => {
  await page.goto('/fr')

  const photo = heroPhoto(page)

  await expect(photo).toHaveAttribute('loading', 'eager')
  await expect(photo).toHaveAttribute('fetchpriority', 'high')
  await expect(photo).toHaveAttribute('srcset', /\/api\/media\/file\/\S+-w480\.webp/)
  await expect
    .poll(() => photo.evaluate((image) => (image as HTMLImageElement).naturalWidth))
    .toBeGreaterThan(0)
})

test('the largest contentful paint of the home page is the hero photo', async ({ page }) => {
  await page.addInitScript(() => {
    const w = window as unknown as { __lcp?: Element | null }

    new PerformanceObserver((list) => {
      for (const entry of list.getEntries()) {
        w.__lcp = (entry as PerformanceEntry & { element: Element | null }).element
      }
    }).observe({ buffered: true, type: 'largest-contentful-paint' })
  })
  await page.goto('/fr')
  // The entrance over, nothing bigger is left to appear.
  await expect.poll(() => hiddenInHero(page)).toEqual([])

  await expect
    .poll(() =>
      page.evaluate(() => {
        const element = (window as unknown as { __lcp?: Element | null }).__lcp

        return element?.matches('.hero-photo img')
          ? 'hero photo'
          : (element?.outerHTML.slice(0, 200) ?? 'no entry')
      }),
    )
    .toBe('hero photo')
})

for (const { dialog, locale, zoomIn } of [
  { dialog: 'Visionneuse d’images', locale: 'fr', zoomIn: 'Zoom avant' },
  { dialog: 'Image viewer', locale: 'en', zoomIn: 'Zoom in' },
]) {
  test(`/${locale}: the lightbox speaks the page's language`, async ({ page }) => {
    await page.goto(`/${locale}/projects/${galleryProject}`)

    await tile(page, media.galleryFirst).click()

    const lightbox = page.getByRole('dialog', { name: dialog })

    await expect(lightbox).toBeVisible()
    await expect(lightbox.getByRole('button', { name: zoomIn })).toBeVisible()
  })
}

for (const { dialog, locale, other, own } of [
  { dialog: 'Visionneuse d’images', locale: 'fr', other: mediaEn, own: media },
  { dialog: 'Image viewer', locale: 'en', other: media, own: mediaEn },
]) {
  test(`/${locale}: the gallery and the lightbox have the alt text of the language`, async ({
    page,
  }) => {
    await page.goto(`/${locale}/projects/${galleryProject}`)

    await expect(tile(page, own.gallerySecond)).toBeVisible()
    await expect(tile(page, own.clip)).toBeVisible()
    await expect(tile(page, other.gallerySecond)).toHaveCount(0)
    await expect(tile(page, other.clip)).toHaveCount(0)

    await tile(page, own.gallerySecond).click()

    await expect(
      page
        .getByRole('dialog', { name: dialog })
        .locator('.yarl__slide_current')
        .getByAltText(own.gallerySecond, { exact: true }),
    ).toBeVisible()
  })

  test(`/${locale}: the journal cover has the alt text of the language`, async ({ page }) => {
    const cover = (name: string) => page.getByRole('img', { exact: true, name })

    // The card of the list, then the opener of the entry's page.
    for (const path of [`/${locale}/journal`, `/${locale}/journal/${journalEntries[0].slug}`]) {
      await page.goto(path)

      await expect(cover(own.cover), path).toBeVisible()
      await expect(cover(other.cover), path).toHaveCount(0)
    }
  })
}

test('a gallery tile whose file fails goes, the others stay', async ({ page }) => {
  await page.goto(`/fr/projects/${galleryProject}`)

  // Uploads get a random suffix: read the file's name off the tile.
  const src = await tile(page, media.galleryFirst).locator('img').getAttribute('src')
  const file = new URL(src!, page.url()).pathname.split('/').pop()!
  const stem = file.replace(/(-w\d+)?\.webp$/, '')
  let aborted = 0

  // The file and its smaller copies. Routing also turns the HTTP cache off.
  await page.route(
    (url) =>
      url.pathname.startsWith('/api/media/file/') &&
      url.pathname
        .split('/')
        .pop()!
        .replace(/(-w\d+)?\.webp$/, '') === stem,
    (route) => {
      aborted += 1
      return route.abort()
    },
  )
  await page.reload()
  // Tiles load lazily: bring the gallery on screen.
  await tile(page, media.gallerySecond).scrollIntoViewIfNeeded()

  await expect.poll(() => aborted).toBeGreaterThan(0)
  await expect(tile(page, media.galleryFirst)).toHaveCount(0)
  await expect(tile(page, media.gallerySecond)).toBeVisible()
  await expect(tile(page, media.clip)).toBeVisible()
})

test('a visitor reads the files but cannot list the uploads', async ({ page, request }) => {
  await page.goto('/fr')

  const src = await heroPhoto(page).getAttribute('src')

  expect(src).toContain('/api/media/file/')

  // `request` carries no session: an anonymous visitor.
  const image = await request.get(src!)

  expect(image.status()).toBe(200)
  expect(image.headers()['content-type']).toBe('image/webp')

  const video = await request.get('/api/videos/file/clip.webm')

  expect(video.status()).toBe(200)
  expect(video.headers()['content-type']).toBe('video/webm')

  for (const collection of ['media', 'videos']) {
    const list = await request.get(`/api/${collection}`)

    expect(list.status(), collection).toBe(403)
  }
})
