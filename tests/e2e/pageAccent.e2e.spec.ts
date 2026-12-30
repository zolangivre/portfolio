import { expect, test, type Page } from '@playwright/test'

import { DEFAULT_PALETTE_KEY, FOREGROUND_TONES, getPaletteColor } from '../../src/lib/theme/palette'
import { loginAsEditor } from './api'
import { journalEntries, media, projects } from './fixtures'

/**
 * A project or journal page in its own colour, with a halo behind its image.
 * The seed colours the first project and the first entry; the settings keep the
 * default colour of the site.
 */

const [alpha, beta, gamma] = projects
const [first, second] = journalEntries

const coloured = [
  { color: alpha.accentColor!, path: `/fr/projects/${alpha.slug}` },
  { color: first.accentColor!, path: `/fr/journal/${first.slug}` },
]

type Scheme = 'dark' | 'light'

const themeOf = (key: string, scheme: Scheme) => {
  const color = getPaletteColor(key)
  const tone = scheme === 'light' ? color.fgOnLight : color.fgOnDark

  return {
    accent: color[scheme],
    accent2: color[scheme],
    accentFg: FOREGROUND_TONES[tone],
  }
}

const pageTheme = (page: Page) =>
  page.evaluate(() => {
    const style = getComputedStyle(document.documentElement)
    const token = (name: string) => style.getPropertyValue(name).trim()

    return {
      accent: token('--accent'),
      accent2: token('--accent-2'),
      accentFg: token('--accent-fg'),
    }
  })

const expectTheme = (page: Page, key: string, scheme: Scheme) =>
  expect.poll(() => pageTheme(page)).toEqual(themeOf(key, scheme))

const halo = (page: Page) => page.locator('article .media-halo')

/** How far the halo reaches past the image on each side; negative is inside. */
const haloBleed = (page: Page) =>
  halo(page).evaluate((element, alt) => {
    const image = element.closest('article')!.querySelector(`img[alt="${alt}"]`)!
    const outer = element.getBoundingClientRect()
    const inner = image.getBoundingClientRect()

    return {
      bottom: Math.round(outer.bottom - inner.bottom),
      left: Math.round(inner.left - outer.left),
      right: Math.round(outer.right - inner.right),
      top: Math.round(inner.top - outer.top),
    }
  }, media.cover)

for (const scheme of ['light', 'dark'] as const) {
  test.describe(`${scheme} theme`, () => {
    test.use({ colorScheme: scheme })

    test('a page with a colour takes it, from the logo to the reading bar', async ({ page }) => {
      for (const { color, path } of coloured) {
        await page.goto(path)
        await expectTheme(page, color, scheme)
      }
    })

    test('the other pages keep the colour of the site', async ({ page }) => {
      for (const path of [
        '/fr',
        '/fr/projects',
        '/fr/journal',
        `/fr/projects/${beta.slug}`,
        `/fr/journal/${second.slug}`,
      ]) {
        await page.goto(path)
        await expectTheme(page, DEFAULT_PALETTE_KEY, scheme)
      }
    })

    test('the halo of the journal is faint enough to read over', async ({ page }) => {
      await page.goto(`/fr/journal/${first.slug}`)

      await expect(halo(page)).toHaveCSS('opacity', scheme === 'light' ? '0.45' : '0.35')
      await expect(halo(page)).toHaveCSS('filter', 'blur(48px)')
    })
  })
}

test('the colour is the same in English', async ({ page }) => {
  await page.goto(`/en/projects/${alpha.slug}`)

  await expectTheme(page, alpha.accentColor!, 'light')
})

test.describe('without JavaScript', () => {
  test.use({ javaScriptEnabled: false })

  test('the colour is already in the HTML', async ({ page }) => {
    for (const { color, path } of coloured) {
      await page.goto(path)
      await expectTheme(page, color, 'light')
    }
  })
})

const returns = [
  {
    back: '← Retour aux projets',
    card: `#project-${alpha.slug}`,
    color: alpha.accentColor!,
    list: '/fr/projects',
    name: alpha.fr,
    page: `/fr/projects/${alpha.slug}`,
  },
  {
    back: '← Retour au journal',
    card: `#entry-${first.slug}`,
    color: first.accentColor!,
    list: '/fr/journal',
    name: first.fr,
    page: `/fr/journal/${first.slug}`,
  },
]

for (const visit of returns) {
  test(`the back link to ${visit.list} brings the colour of the site back`, async ({ page }) => {
    await page.goto(visit.list)
    // Survives a client-side navigation only.
    await page.evaluate(() => ((window as unknown as { kept: boolean }).kept = true))

    await page.locator(visit.card).getByRole('link', { name: visit.name }).first().click()
    await expect(page).toHaveURL(visit.page)
    await expectTheme(page, visit.color, 'light')

    await page.getByRole('link', { name: visit.back }).click()
    await expect(page).toHaveURL(new RegExp(`${visit.list}#`))
    await expectTheme(page, DEFAULT_PALETTE_KEY, 'light')

    expect(await page.evaluate(() => (window as unknown as { kept?: boolean }).kept)).toBe(true)
  })
}

test('going on to a project without a colour drops the previous one', async ({ page }) => {
  await page.goto(`/fr/projects/${alpha.slug}`)
  await expectTheme(page, alpha.accentColor!, 'light')

  await page
    .getByRole('navigation', { name: 'Navigation entre les projets' })
    .getByRole('link', { name: new RegExp(beta.fr) })
    .click()

  await expect(page).toHaveURL(`/fr/projects/${beta.slug}`)
  await expectTheme(page, DEFAULT_PALETTE_KEY, 'light')
})

test.describe('halo', () => {
  test('glows with the photo itself behind a journal cover, under the date', async ({ page }) => {
    await page.goto(`/fr/journal/${first.slug}`)

    await expect(halo(page)).toHaveCount(1)
    await expect(halo(page)).toBeVisible()
    await expect(halo(page)).toHaveAttribute('aria-hidden', 'true')
    await expect(halo(page)).toHaveCSS('background-image', /^url\("data:image\//)
    await expect(halo(page)).toHaveCSS('pointer-events', 'none')
    await expect(halo(page)).toHaveCSS('z-index', '-1')
    await expect(halo(page)).toHaveCSS('border-radius', '36px')
    // 24px inside the top of the image, past it everywhere else.
    await expect.poll(() => haloBleed(page)).toEqual({ bottom: 24, left: 24, right: 24, top: -24 })
  })

  test('glows in the colour of the page behind a mockup, the size of the device', async ({
    page,
  }) => {
    await page.goto(`/fr/projects/${alpha.slug}`)

    await expect(halo(page)).toHaveCount(1)
    await expect(halo(page)).toBeVisible()

    const hex = getPaletteColor(alpha.accentColor).light
    const rgb = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16)).join(', ')
    const background = await halo(page).evaluate((element) => {
      const { backgroundColor, backgroundImage } = getComputedStyle(element)

      return `${backgroundColor} ${backgroundImage}`
    })

    expect(background).toContain(`rgb(${rgb})`)
    expect(background).not.toContain('url(')

    // A laptop takes 78% of its row: the halo follows it, not the row.
    const share = await halo(page).evaluate((element) => {
      const column = element.closest('article')!.querySelector('h1')!.closest('article > div')!
      const { paddingLeft, paddingRight } = getComputedStyle(column)
      const width = column.clientWidth - parseFloat(paddingLeft) - parseFloat(paddingRight)

      return element.getBoundingClientRect().width / width
    })

    expect(share).toBeGreaterThan(0.5)
    expect(share).toBeLessThan(0.9)
  })

  // A recording has no <img>: it is not a missing file.
  test('glows behind a screen recording too', async ({ page, request }) => {
    const admin = await loginAsEditor(request)
    const { docs } = await admin.find('projects', { slug: { equals: beta.slug } })
    const { id } = docs[0]!

    try {
      await admin.update('projects', id, { accentColor: 'teal' })
      await page.goto(`/fr/projects/${beta.slug}`)

      await expect(halo(page)).toHaveCount(1)
      await expect(halo(page)).toBeVisible()
    } finally {
      await admin.update('projects', id, { accentColor: null })
    }
  })

  // No colour picked: the page looks as if the field didn't exist.
  test('is not there on pages that keep the colour of the site', async ({ page, request }) => {
    await page.goto(`/fr/projects/${beta.slug}`)
    await expect(page.locator('article video').first()).toBeAttached()
    await expect(halo(page)).toHaveCount(0)

    const admin = await loginAsEditor(request)
    const { docs } = await admin.find('journal', { slug: { equals: first.slug } })
    const { id } = docs[0]!

    try {
      await admin.update('journal', id, { accentColor: null })
      await page.goto(`/fr/journal/${first.slug}`)

      await expect(page.getByRole('img', { name: media.cover })).toBeVisible()
      await expectTheme(page, DEFAULT_PALETTE_KEY, 'light')
      await expect(halo(page)).toHaveCount(0)
    } finally {
      await admin.update('journal', id, { accentColor: first.accentColor })
    }
  })

  test('is not there without an image, nor on the lists', async ({ page }) => {
    for (const path of [
      `/fr/projects/${gamma.slug}`,
      `/fr/journal/${second.slug}`,
      '/fr/projects',
      '/fr/journal',
    ]) {
      await page.goto(path)
      await expect(page.locator('h1').first()).toBeVisible()
      await expect(page.locator('.media-halo:visible')).toHaveCount(0)
    }
  })

  test('goes away when the file of the photo is missing', async ({ page }) => {
    await page.route(/e2e-cover/, (route) => route.abort())
    await page.goto(`/fr/journal/${first.slug}`)

    await expect(page.getByRole('img', { name: media.cover })).toHaveCount(0)
    await expect(halo(page)).toHaveCount(1)
    await expect(halo(page)).toBeHidden()
  })

  test('goes away when more contrast is asked for', async ({ page }) => {
    await page.goto(`/fr/journal/${first.slug}`)
    await expect(halo(page)).toBeVisible()

    await page.emulateMedia({ contrast: 'more' })

    await expect(halo(page)).toBeHidden()
  })

  test('goes away when less transparency is asked for', async ({ page }) => {
    await page.goto(`/fr/journal/${first.slug}`)
    await expect(halo(page)).toBeVisible()

    // Playwright has no option for this one.
    const session = await page.context().newCDPSession(page)
    await session.send('Emulation.setEmulatedMedia', {
      features: [{ name: 'prefers-reduced-transparency', value: 'reduce' }],
    })

    await expect(halo(page)).toBeHidden()
  })
})

test.describe('at phone width', () => {
  test.use({ viewport: { height: 844, width: 390 } })

  for (const { path } of coloured) {
    test(`${path} does not scroll sideways, halo included`, async ({ page }) => {
      await page.goto(path)
      await expect(halo(page)).toBeVisible()

      const overflow = await page.evaluate(() => {
        const { clientWidth, scrollWidth } = document.documentElement

        return scrollWidth - clientWidth
      })

      expect(overflow).toBe(0)
    })
  }

  test('the halo does not reach past the sides of the photo', async ({ page }) => {
    await page.goto(`/fr/journal/${first.slug}`)

    await expect.poll(() => haloBleed(page)).toEqual({ bottom: 24, left: 0, right: 0, top: -24 })
  })
})
