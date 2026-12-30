import { expect, test, type Page } from '@playwright/test'

import { DEFAULT_PALETTE_KEY, getPaletteColor } from '../../src/lib/theme/palette'
import { loginAsEditor, longExperience, longTestimonial, projectLogo } from './api'
import { journalEntries, media, projects } from './fixtures'
import { hiddenInHeader, hiddenInHero, primaryNav } from './ui'

/**
 * Runs in the mobile project only (an iPhone on WebKit, see
 * playwright.config.ts), where the header collapses into a drawer.
 */

const openButton = (page: Page) => page.getByRole('button', { name: 'Ouvrir le menu' })
const closeButton = (page: Page) => page.getByRole('button', { name: 'Fermer le menu' })

test.beforeEach(async ({ page }) => {
  await page.goto('/fr/journal')
})

test('the closed menu keeps its links out of reach', async ({ page }) => {
  await expect(openButton(page)).toHaveAttribute('aria-expanded', 'false')
  // Hidden, not just slid off-screen: out of the tab order and the
  // accessibility tree as well.
  await expect(primaryNav(page)).toBeHidden()
})

test('the menu opens, and closes with Escape', async ({ page }) => {
  await openButton(page).click()

  await expect(closeButton(page)).toHaveAttribute('aria-expanded', 'true')
  await expect(primaryNav(page).getByRole('link', { name: 'Projets' })).toBeVisible()
  // The page behind stays put while the drawer is open.
  expect(await page.evaluate(() => document.body.style.overflow)).toBe('hidden')

  await page.keyboard.press('Escape')

  await expect(openButton(page)).toHaveAttribute('aria-expanded', 'false')
  await expect(primaryNav(page)).toBeHidden()
  expect(await page.evaluate(() => document.body.style.overflow)).toBe('')
})

test('tapping outside the drawer closes it', async ({ page }) => {
  await openButton(page).click()
  await expect(primaryNav(page)).toBeVisible()

  // The scrim covers the page to the left of the drawer.
  await page.mouse.click(20, 400)

  await expect(openButton(page)).toHaveAttribute('aria-expanded', 'false')
})

// The only theme switch WebKit runs: on a scrolled page the header goes through
// the reveal as part of the page, and takes its own transition layer back after.
// On a project page, not the home page: without a GPU, WebKit answers nothing
// while it draws the reveal, and the long home page kept it busy past the 5s an
// assertion waits on a loaded runner.
test('the theme switches from the menu of a scrolled page', async ({ page }) => {
  const html = page.locator('html')
  const header = page.locator('.site-header')

  await page.goto(`/fr/projects/${projects[0]!.slug}`)
  await page.evaluate(() => window.scrollTo({ behavior: 'instant', top: 800 }))
  await expect(header).toHaveAttribute('data-scrolled', 'true')

  await openButton(page).click()
  // The drawer slides in sideways, and the two theme buttons sit side by
  // side: a tap while it still moves can land on « Thème clair », which
  // changes nothing (CI: the page stayed light). Tap once it's at rest.
  await expect
    .poll(() => page.locator('.site-header-nav').evaluate((nav) => getComputedStyle(nav).transform))
    .toMatch(/^(none|matrix\(1, 0, 0, 1, 0, 0\))$/)
  await page
    .getByRole('group', { name: 'Changer de thème' })
    .getByRole('button', { name: 'Thème sombre' })
    .click()

  await expect(html).toHaveClass(/\bdark\b/)
  await expect(html).not.toHaveAttribute('data-theme-transition')
  await expect(header).toHaveAttribute('data-scrolled', 'true')
  expect(await header.evaluate((element) => getComputedStyle(element).viewTransitionName)).toBe(
    'site-header',
  )
})

test('choosing a link closes the menu and goes there', async ({ page }) => {
  await openButton(page).click()
  await primaryNav(page).getByRole('link', { name: 'Projets' }).click()

  await expect(page).toHaveURL('/fr/projects')
  await expect(page.getByRole('heading', { level: 1, name: 'Tous les projets' })).toBeVisible()
  await expect(openButton(page)).toHaveAttribute('aria-expanded', 'false')
})

test('choosing « Projets » on the home page scrolls to the section', async ({ page }) => {
  await page.goto('/fr')
  await openButton(page).click()
  await primaryNav(page).getByRole('link', { name: 'Projets' }).click()

  await expect(page).toHaveURL('/fr#projects')
  await expect(page.locator('#projects')).toBeInViewport()
  await expect(openButton(page)).toHaveAttribute('aria-expanded', 'false')
})

for (const path of [
  '/fr',
  '/en',
  '/fr/projects',
  '/en/projects',
  `/fr/projects/${projects[0]!.slug}`,
  '/fr/journal',
  `/fr/journal/${journalEntries[0].slug}`,
]) {
  test(`${path} does not scroll sideways`, async ({ page }) => {
    await page.goto(path)

    const overflow = await page.evaluate(
      () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
    )

    expect(overflow).toBeLessThanOrEqual(0)
  })
}

// The hero's entrance is CSS alone: WebKit has to play it to the end too.
test('the hero of the home page finishes its entrance', async ({ page }) => {
  await page.goto('/fr')

  await expect.poll(() => hiddenInHero(page)).toEqual([])
})

test('the contact fields are at least 16px, so iOS does not zoom on focus', async ({ page }) => {
  await page.goto('/fr#contact')

  const form = page.locator('#contact form')

  for (const label of ['Nom', 'Email', 'Message']) {
    const fontSize = await form
      .getByLabel(label)
      .evaluate((field) => parseFloat(getComputedStyle(field).fontSize))

    expect(fontSize, label).toBeGreaterThanOrEqual(16)
  }
})

// Wider than Tailwind's `sm`, where a mouse gets smaller fields.
test('the contact fields stay at 16px with the phone in landscape', async ({ page }) => {
  await page.setViewportSize({ height: 393, width: 852 })
  await page.goto('/fr#contact')

  const fontSize = await page
    .locator('#contact form')
    .getByLabel('Email')
    .evaluate((field) => parseFloat(getComputedStyle(field).fontSize))

  expect(fontSize).toBeGreaterThanOrEqual(16)
})

test('the header pane keeps its rounded ends on screen in landscape', async ({ page }) => {
  await page.setViewportSize({ height: 393, width: 852 })

  const pane = await page.locator('.site-header-inner').evaluate((inner) => {
    const box = inner.getBoundingClientRect()
    const { left, right } = getComputedStyle(inner, '::before')

    return { left: box.left + parseFloat(left), right: box.right - parseFloat(right) }
  })

  expect(pane.left).toBeGreaterThanOrEqual(0)
  expect(pane.right).toBeLessThanOrEqual(852)
})

test('the menu scrolls to its switchers in landscape', async ({ page }) => {
  await page.setViewportSize({ height: 393, width: 852 })
  await openButton(page).click()

  const theme = page.getByRole('group', { name: 'Changer de thème' })

  await theme.scrollIntoViewIfNeeded()
  await expect(theme).toBeInViewport({ ratio: 1 })
})

test("the browser's bars follow the theme the visitor picks", async ({ page }) => {
  // What the browser paints: the first tag that applies.
  const barColor = () =>
    page.evaluate(
      () =>
        [...document.querySelectorAll<HTMLMetaElement>('meta[name="theme-color"]')].find(
          (meta) => !meta.media || window.matchMedia(meta.media).matches,
        )?.content,
    )

  await page.emulateMedia({ colorScheme: 'light' })
  await page.evaluate(() => localStorage.setItem('theme', 'dark'))
  await page.reload()
  await expect.poll(barColor).toBe('#0a0d11')

  await page.evaluate(() => localStorage.setItem('theme', 'light'))
  await page.reload()
  await expect.poll(barColor).toBe('#f4f5f2')
})

test('a tap leaves no hover state behind', async ({ page }) => {
  await page.goto(`/fr/journal/${journalEntries[0].slug}`)

  // `hover` styles of our own stylesheets that a finger would trigger too.
  const ungated = await page.evaluate(() => {
    const found: string[] = []
    const walk = (rules: CSSRuleList) => {
      for (const rule of rules) {
        if (rule instanceof CSSMediaRule && !window.matchMedia(rule.conditionText).matches) {
          continue
        }
        if (
          rule instanceof CSSStyleRule &&
          /^\.(site|media|copy|link|category|theme|language)[^,]*:hover/.test(rule.selectorText)
        ) {
          found.push(rule.selectorText)
        }
        if ('cssRules' in rule) walk((rule as CSSGroupingRule).cssRules)
      }
    }

    for (const sheet of document.styleSheets) walk(sheet.cssRules)

    return found
  })

  expect(ungated).toEqual([])
})

// WCAG 2.5.8: a target is at least 24 CSS px wide and tall (plan 014, UX-1).
test('the dots of the projects shelf are at least 24px wide', async ({ page }) => {
  await page.goto('/fr#projects')

  const dots = page.locator('#projects').getByRole('group', { name: 'Aller à un projet' })
  const buttons = dots.getByRole('button')

  await expect(buttons).toHaveCount(projects.length)

  for (const button of await buttons.all()) {
    const box = await button.boundingBox()

    expect(box!.width).toBeGreaterThanOrEqual(24)
    expect(box!.height).toBeGreaterThanOrEqual(24)
  }
})

// The seed features none, so the other tests see the three-project fallback;
// the real site shows this row.
test('the featured projects swipe as one row', async ({ page, request }) => {
  const admin = await loginAsEditor(request)
  const featured = [projects[0]!, projects[2]!]
  const { docs } = await admin.find('projects', {
    slug: { in: featured.map((project) => project.slug).join(',') },
  })
  expect(docs).toHaveLength(2)

  try {
    for (const { id } of docs) await admin.update('projects', id, { featured: true })
    await page.goto('/fr#projects')

    const dots = page
      .locator('#projects')
      .getByRole('group', { name: 'Aller à un projet' })
      .getByRole('button')

    await expect(dots).toHaveCount(2)
    await dots.nth(1).tap()
    await expect(dots.nth(1)).toHaveAttribute('aria-current', 'true')
    await expect(page.locator(`#project-${featured[1]!.slug}`)).toBeInViewport({ ratio: 0.5 })
  } finally {
    for (const { id } of docs) await admin.update('projects', id, { featured: false })
  }
})

test('a project page takes its own colour, and gives it back on the way out', async ({ page }) => {
  const project = projects[0]!
  const accent = () =>
    page.evaluate(() =>
      getComputedStyle(document.documentElement).getPropertyValue('--accent').trim(),
    )

  await page.goto('/fr/projects')
  await page
    .locator(`#project-${project.slug}`)
    .getByRole('link', { name: project.fr })
    .first()
    .tap()
  await expect(page).toHaveURL(`/fr/projects/${project.slug}`)
  await expect.poll(accent).toBe(getPaletteColor(project.accentColor).light)

  await page.getByRole('link', { name: '← Retour aux projets' }).tap()
  await expect(page).toHaveURL(/\/fr\/projects#/)
  await expect.poll(accent).toBe(getPaletteColor(DEFAULT_PALETTE_KEY).light)
})

// The seed only frames laptops. A phone is sized by its height, and the box
// the halo fills has to follow, in WebKit too.
test('the halo keeps to the phone it glows behind', async ({ page, request }) => {
  const admin = await loginAsEditor(request)
  const { docs } = await admin.find('projects', { slug: { equals: projects[0]!.slug } })
  const { id } = docs[0]!

  try {
    await admin.update('projects', id, { mockupFrame: 'phone' })
    await page.goto(`/fr/projects/${projects[0]!.slug}`)

    const halo = page.locator('article .media-halo')
    await expect(halo).toBeVisible()

    const { height, width, x } = (await halo.boundingBox())!

    expect(width / height).toBeCloseTo(9 / 19.5, 1)
    expect(x + width / 2).toBeCloseTo(page.viewportSize()!.width / 2, 0)
  } finally {
    await admin.update('projects', id, { mockupFrame: 'desktop' })
  }
})

test('the copy-email button answers a tap on a 44px square', async ({ page }) => {
  await page.goto('/fr#contact')

  const button = page.getByRole('button', { name: 'Copier l’adresse email' })

  await button.scrollIntoViewIfNeeded()
  const box = (await button.boundingBox())!
  // Probe just inside a 44px square centred on the button, whether the extra
  // room comes from the box itself or from a pseudo-element around it.
  const reach = 44 / 2 - 0.5
  const hits = (x: number, y: number) =>
    page.evaluate(
      ([px, py]) =>
        document.elementFromPoint(px!, py!)?.closest('button')?.getAttribute('aria-label') ?? null,
      [x, y],
    )
  const label = await button.getAttribute('aria-label')
  const middleX = box.x + box.width / 2
  const middleY = box.y + box.height / 2

  expect(await hits(middleX - reach, middleY)).toBe(label)
  expect(await hits(middleX + reach, middleY)).toBe(label)
  expect(await hits(middleX, middleY - reach)).toBe(label)
  expect(await hits(middleX, middleY + reach)).toBe(label)
})

// UX-4 (plans 015 and 034): the typed title of a detail page lays out its whole
// text from the first paint, so its height and line breaks never change while it
// types. The seeded title fits one line on a phone: the h1 is narrowed so it
// wraps, as a real two-line title does. The CSS animations are played again and
// held at the start, middle and end of the typing, rather than caught in passing.
test('the typed title of a journal entry keeps its lines while it types', async ({ page }) => {
  const title = journalEntries[0].fr

  await page.goto(`/fr/journal/${journalEntries[0].slug}`)
  await page.addStyleTag({ content: 'h1 { max-width: 6em; }' })

  const heading = page.getByRole('heading', { level: 1, name: title })

  await expect(heading).toBeVisible()

  const steps = await heading.evaluate(async (h1) => {
    await document.fonts.ready

    const letters = [...h1.querySelectorAll<HTMLElement>('.typed-letter')]

    for (const element of h1.querySelectorAll<HTMLElement>('*')) {
      element.style.animation = 'none'
      void element.offsetWidth
      element.style.removeProperty('animation')
    }

    const animations = document
      .getAnimations()
      .filter(({ effect }) => h1.contains((effect as KeyframeEffect).target))

    animations.forEach((animation) => animation.pause())

    // Each character's line, read from the text itself, whatever wraps it.
    const lines = () => {
      const walker = document.createTreeWalker(h1, NodeFilter.SHOW_TEXT)
      const tops: { character: string; top: number }[] = []

      for (let node = walker.nextNode(); node; node = walker.nextNode()) {
        const text = node.textContent!

        for (let index = 0; index < text.length; index += 1) {
          const range = document.createRange()

          range.setStart(node, index)
          range.setEnd(node, index + 1)
          tops.push({
            character: text[index]!,
            top: Math.round(range.getClientRects()[0]?.top ?? -1),
          })
        }
      }

      return tops
    }

    // 300ms before the first letter, 55ms for each; the last step is past them.
    return [0, 300 + (letters.length / 2) * 55, 300 + (letters.length + 2) * 55].map((time) => {
      animations.forEach((animation) => {
        animation.currentTime = time
      })

      const characters = lines()
      // Words that don't sit on a single line.
      const split: string[] = []
      let word: typeof characters = []

      for (const entry of [...characters, { character: ' ', top: 0 }]) {
        if (/\s/.test(entry.character)) {
          if (new Set(word.map(({ top }) => top)).size > 1) {
            split.push(word.map(({ character }) => character).join(''))
          }
          word = []
        } else {
          word.push(entry)
        }
      }

      return {
        height: Math.round(h1.getBoundingClientRect().height),
        lines: characters
          .filter(({ character }) => !/\s/.test(character))
          .map(({ top }) => top - Math.round(h1.getBoundingClientRect().top)),
        split,
        untyped: letters.filter((letter) => getComputedStyle(letter).color === 'rgba(0, 0, 0, 0)')
          .length,
      }
    })
  })

  const [start, middle, end] = steps as [(typeof steps)[0], (typeof steps)[0], (typeof steps)[0]]

  // The three moments really are three states of the typing.
  expect(start.untyped, 'letters untyped at the start').toBe([...title].length)
  expect(middle.untyped).toBeGreaterThan(0)
  expect(middle.untyped).toBeLessThan(start.untyped)
  expect(end.untyped).toBe(0)

  expect(new Set(start.lines).size, 'the title wraps').toBeGreaterThan(1)
  for (const step of [start, middle, end]) {
    expect(step.height).toBe(start.height)
    expect(step.lines).toEqual(start.lines)
    expect(step.split).toEqual([])
  }
})

// The header's entrance is CSS alone too: WebKit has to play it to the end.
test('the header of a project page finishes its entrance', async ({ page, request }) => {
  const remove = await projectLogo(request)

  try {
    await page.goto(`/fr/projects/${projects[0]!.slug}`)

    await expect.poll(() => hiddenInHeader(page, { logo: true })).toEqual([])
  } finally {
    await remove()
  }
})

test('the header of a journal entry finishes its entrance', async ({ page }) => {
  await page.goto(`/fr/journal/${journalEntries[0].slug}`)

  await expect.poll(() => hiddenInHeader(page)).toEqual([])
})

// The dividers draw themselves with the scroll: the last one has to be done by
// the end of the page, where there's nothing left to scroll.
test('the last divider of a journal entry is whole at the bottom of the page', async ({ page }) => {
  await page.goto(`/fr/journal/${journalEntries[0].slug}`)
  await page.evaluate(() =>
    window.scrollTo({ behavior: 'instant', top: document.documentElement.scrollHeight }),
  )

  await expect
    .poll(() =>
      page
        .locator('.divider')
        .last()
        .evaluate((line) => new DOMMatrix(getComputedStyle(line).transform).a),
    )
    .toBe(1)
})

// Plan 019: a screen recording with a poster costs a phone nothing until it is
// on screen.
test('the video of a project mockup is only fetched once on screen', async ({ page }) => {
  // Answers, not requests: with `preload="none"` WebKit opens one and drops it
  // before it reaches the server. Playwright reports that as a status of 0.
  const answers: string[] = []

  page.on('response', (response) => {
    const { pathname } = new URL(response.url())

    if (pathname.startsWith('/api/videos/file/') && response.status() > 0) {
      answers.push(`${response.status()} ${response.url()}`)
    }
  })
  // Short enough to leave the mockup below the fold at load.
  await page.setViewportSize({ height: 160, width: 393 })
  await page.goto(`/fr/projects/${projects[1]!.slug}`)
  await page.waitForLoadState('networkidle')

  const video = page.getByLabel(media.clip, { exact: true })
  // Above 0 once something of the file has been read. Checked besides the
  // answers: WebKit doesn't report every media request to Playwright.
  const readyState = () => video.evaluate((element) => (element as HTMLVideoElement).readyState)

  await expect(video).toHaveAttribute('preload', 'none')
  await expect(video).toHaveAttribute('poster', /\/api\/media\/file\//)
  await expect(video).not.toBeInViewport()
  expect(await readyState()).toBe(0)
  expect(answers).toEqual([])

  await video.scrollIntoViewIfNeeded()

  await expect.poll(readyState).toBeGreaterThan(0)
})

// Only the two ends of the fade, which WebKit reaches however few frames it
// draws; interruptions.e2e.spec.ts follows it frame by frame in Chromium.
test('the foot of a folded experience fades, except while it is open', async ({
  page,
  request,
}) => {
  const remove = await longExperience(request)

  try {
    await page.goto('/fr')

    const body = page.locator('.timeline-details-body').first()
    const toggle = page.locator('.timeline-details-toggle').first()
    const fade = () =>
      body.evaluate((element) => getComputedStyle(element).getPropertyValue('--fold-fade'))

    // Set by the first measure: the button answers from here on.
    await expect(body).toHaveAttribute('style', /--fold-height/)
    // 40px and not 2.5rem: the engine took the registered length.
    expect(await fade()).toBe('40px')
    expect(await body.evaluate((element) => getComputedStyle(element).maskImage)).toContain(
      'linear-gradient',
    )

    await toggle.tap()
    await expect.poll(fade).toBe('0px')

    await toggle.tap()
    await expect.poll(fade).toBe('40px')
  } finally {
    await remove()
  }
})

// Only the two ends, which WebKit reaches however few frames it draws.
test('a long testimonial opens whole, and closes back to its six lines', async ({
  page,
  request,
}) => {
  const remove = await longTestimonial(request)

  try {
    await page.goto('/fr')

    const card = page.locator('#testimonials article').filter({ hasText: 'E2E client' })
    const text = card.locator('p').first()
    const height = () => text.evaluate((element: HTMLElement) => element.offsetHeight)
    // The spring clears the inline height once it has arrived.
    const settled = () => expect.poll(() => text.evaluate((p) => p.style.height)).toBe('')

    // Shown by the first measure: the button answers from here on.
    await expect(card.getByRole('button', { name: 'Lire la suite' })).toBeVisible()
    await expect(text).toHaveCSS('-webkit-line-clamp', '6')
    const sixLines = await height()

    await card.getByRole('button', { name: 'Lire la suite' }).tap()
    await expect(text).toHaveAttribute('data-folded', 'false')
    await settled()
    await expect(text).toHaveCSS('-webkit-line-clamp', 'none')
    expect(await height()).toBeGreaterThan(sixLines)
    expect(await text.evaluate((p) => p.scrollHeight - p.clientHeight)).toBe(0)

    await card.getByRole('button', { name: 'Réduire' }).tap()
    await expect(text).toHaveAttribute('data-folded', 'true')
    await settled()
    expect(await height()).toBe(sixLines)
    await expect(card.getByRole('button', { name: 'Lire la suite' })).toBeVisible()
  } finally {
    await remove()
  }
})

// The answer is held back, so the button stays on "sending" and no message
// reaches the database.
test('the send button fades from one label to the other, at the same width', async ({ page }) => {
  await page.route('**/fr', (route) => {
    if (route.request().method() !== 'POST') {
      return route.continue()
    }
  })
  await page.goto('/fr#contact')

  const form = page.locator('#contact form')

  await form.getByLabel('Nom').fill('E2E Visitor')
  await form.getByLabel('Email').fill('visitor@example.com')
  await form.getByLabel('Message').fill('Never sent.')

  const button = form.locator('button[type="submit"]')
  const submit = button.getByText('Envoyer', { exact: true })
  const sending = button.getByText('Envoi en cours…')
  const width = () => button.evaluate((element: HTMLElement) => element.offsetWidth)
  const widthAtRest = await width()

  for (const label of [submit, sending]) {
    await expect(label).toHaveCSS('transition-property', 'opacity, translate')
  }

  await button.tap()

  await expect(button).toHaveAccessibleName('Envoi en cours…')
  await expect(sending).toHaveCSS('opacity', '1')
  await expect(submit).toHaveCSS('opacity', '0')
  // Disabled, it dims: the entrance animation must not hold it at full opacity.
  await expect(button).toHaveCSS('opacity', '0.6')
  expect(await width()).toBe(widthAtRest)
})
