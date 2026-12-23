import { expect, test, type Locator, type Page } from '@playwright/test'
import sharp from 'sharp'

import { textToLexicalParagraphs } from '../../src/lib/richText'
import { experienceWith, loginAsEditor } from './api'
import { journalEntries, projects } from './fixtures'

const [alpha] = projects

/** Laid-out widths, which a Reveal still scaling its content doesn't change. */
const widths = (elements: Locator) =>
  elements.evaluateAll((nodes) => nodes.map((node) => (node as HTMLElement).offsetWidth))

/** The blocks of every text on the page. */
const textBlocks = (page: Page) => page.locator('.rich-text > *')

const paragraph = (text: string) => textToLexicalParagraphs(text).root.children[0]!

const heading = (tag: 'h2' | 'h3', text: string, format = 0) => ({
  children: [{ detail: 0, format, mode: 'normal', style: '', text, type: 'text', version: 1 }],
  direction: 'ltr' as const,
  format: '' as const,
  indent: 0,
  tag,
  type: 'heading',
  version: 1,
})

const richText = (...children: ReturnType<typeof heading | typeof paragraph>[]) => {
  const content = textToLexicalParagraphs('')

  return { root: { ...content.root, children } }
}

const styles = (element: Locator) =>
  element.evaluate((node) => {
    const style = getComputedStyle(node)

    return {
      fontSize: style.fontSize,
      fontWeight: style.fontWeight,
      letterSpacing: style.letterSpacing,
      lineHeight: style.lineHeight,
      marginBottom: style.marginBottom,
      marginTop: style.marginTop,
    }
  })

/** Average brightness (0–255) of a region of the screen. */
async function brightness(
  page: Page,
  clip: { x: number; y: number; width: number; height: number },
) {
  const { channels } = await sharp(await page.screenshot({ clip })).stats()

  return (channels[0].mean + channels[1].mean + channels[2].mean) / 3
}

test.describe('theme toggle', () => {
  test.use({ colorScheme: 'light' })

  test('switches theme and remembers the choice', async ({ page }) => {
    const html = page.locator('html')
    const themes = page.getByRole('group', { name: 'Changer de thème' })

    await page.goto('/fr')
    await expect(html).not.toHaveClass(/\bdark\b/)

    await themes.getByRole('button', { name: 'Thème sombre' }).click()
    await expect(html).toHaveClass(/\bdark\b/)
    await expect(themes.getByRole('button', { name: 'Thème sombre' })).toHaveAttribute(
      'aria-pressed',
      'true',
    )

    // Survives a reload and a change of page, over the system preference.
    await page.goto('/fr/journal')
    await expect(html).toHaveClass(/\bdark\b/)

    await themes.getByRole('button', { name: 'Thème clair' }).click()
    await expect(html).not.toHaveClass(/\bdark\b/)
    await page.reload()
    await expect(html).not.toHaveClass(/\bdark\b/)
  })

  // On its own transition layer, the header took the new theme at once, its
  // fade to the page colour darkening the old page until the reveal got there.
  test('the reveal starts from the old theme under a scrolled header', async ({ page }) => {
    // Holds the transition on its first frame: the circle has no size yet, so
    // what's on screen is the old theme, everywhere.
    await page.addInitScript(() => {
      const start = document.startViewTransition.bind(document)

      document.startViewTransition = (callback) => {
        const transition = start(callback)

        void transition.ready.then(() => {
          for (const animation of document.getAnimations()) {
            const effect = animation.effect as KeyframeEffect

            if (effect.pseudoElement?.startsWith('::view-transition')) {
              animation.pause()
              animation.currentTime = 0
            }
          }
          document.documentElement.dataset.revealHeld = ''
        })

        return transition
      }
    })

    await page.goto('/fr')

    const header = page.locator('.site-header')
    const dark = page
      .getByRole('group', { name: 'Changer de thème' })
      .getByRole('button', { name: 'Thème sombre' })

    await page.evaluate(() => window.scrollTo({ behavior: 'instant', top: 800 }))
    await expect(header).toHaveAttribute('data-scrolled', 'true')
    await expect
      .poll(() => header.evaluate((element) => getComputedStyle(element, '::before').opacity))
      .toBe('1')

    // The strip below shows the background through the header's fade, so
    // the page must be the same one when "before" is read and when the old
    // theme is captured. A locator's click (or hover) first scrolls its
    // target into view, and for a button in the sticky header Chromium
    // scrolls the page up 348px even though it's on screen; the background's
    // blobs follow the scroll over the first 100vh, so the old theme was
    // captured on a page 3.3 points darker than "before" (about 5 on CI,
    // right at the threshold). The mouse goes to the button first, without
    // scrolling, and clicks where it is.
    const target = (await dark.boundingBox())!
    await page.mouse.move(target.x + target.width / 2, target.y + target.height / 2)

    // Then the page must be at rest: the header's fade, the section's tint
    // (900ms, it started with the scroll), the blobs' pointer parallax, the
    // button's hover. Only the infinite ones (the logo's caret) keep running.
    await expect
      .poll(() =>
        page.evaluate(
          () =>
            document
              .getAnimations()
              .filter(
                (animation) =>
                  animation.playState === 'running' &&
                  animation.timeline instanceof DocumentTimeline &&
                  animation.effect?.getComputedTiming().endTime !== Infinity,
              ).length,
        ),
      )
      .toBe(0)

    // Left of the glass pane: nothing there but the header's fade.
    const box = await header.boundingBox()
    const edge = { height: box!.height, width: 16, x: 0, y: 0 }
    const before = await brightness(page, edge)

    await page.mouse.down()
    await page.mouse.up()
    await expect(page.locator('html')).toHaveAttribute('data-reveal-held', '')
    expect(await page.evaluate(() => window.scrollY)).toBe(800)

    expect(Math.abs((await brightness(page, edge)) - before)).toBeLessThan(5)
  })
})

test('the skip link is the first stop and moves focus past the header', async ({ page }) => {
  await page.goto('/fr')

  const skipLink = page.getByRole('link', { name: 'Aller au contenu principal' })

  // Off screen until it has the focus. It waits at its final place, moved out
  // of sight by a transform: nothing animates `top`, which would be a layout.
  await expect(skipLink).not.toBeInViewport()
  await expect(skipLink).toHaveCSS('top', '20px')
  await expect(skipLink).toHaveCSS('transition-property', 'transform')

  await page.keyboard.press('Tab')
  await expect(skipLink).toBeFocused()
  // All of it, once it has slid in.
  await expect(skipLink).toBeInViewport({ ratio: 1 })

  await page.keyboard.press('Enter')
  await expect(page).toHaveURL(/#main-content$/)

  // The next Tab lands inside the main content, not back in the header.
  await page.keyboard.press('Tab')
  expect(await page.evaluate(() => Boolean(document.activeElement?.closest('#main-content')))).toBe(
    true,
  )
})

test('security headers are sent on pages and the admin', async ({ request }) => {
  for (const path of ['/fr', '/fr/journal', '/admin/login']) {
    const headers = (await request.get(path)).headers()

    // The site's pages may be framed by the admin's Live Preview, on the
    // same origin only; the admin itself is never framed.
    if (path.startsWith('/admin')) {
      expect(headers['x-frame-options'], path).toBe('DENY')
      expect(headers['content-security-policy'], path).toBeUndefined()
      expect(headers['content-security-policy-report-only'], path).toBeUndefined()
    } else {
      expect(headers['x-frame-options'], path).toBe('SAMEORIGIN')
      expect(headers['content-security-policy'], path).toBe("frame-ancestors 'self'")
      expect(headers['content-security-policy-report-only'], path).toContain("object-src 'none'")
    }
    expect(headers['x-powered-by'], path).toBeUndefined()
    expect(headers['x-content-type-options'], path).toBe('nosniff')
    expect(headers['referrer-policy'], path).toBe('strict-origin-when-cross-origin')
    expect(headers['permissions-policy'], path).toContain('camera=()')
  }
})

test.describe('long texts keep a reading measure', () => {
  test.use({ viewport: { height: 900, width: 1440 } })

  const projectPath = `/fr/projects/${alpha.slug}`

  test('a project text stops at 700px, the rest of the page does not', async ({ page }) => {
    await page.goto(projectPath)

    const blocks = textBlocks(page)
    await expect(blocks.first()).toBeAttached()
    expect(Math.max(...(await widths(blocks)))).toBeLessThanOrEqual(700)

    // Still on the left, under the title.
    const back = (await page.getByRole('link', { name: /Retour/ }).boundingBox())!
    const text = (await page.locator('.rich-text').boundingBox())!
    expect(text.x).toBeCloseTo(back.x, 0)

    // The technology chips, the gallery and the navigation are not text.
    for (const wide of [
      page.getByRole('list', { name: `${alpha.fr} technologies` }),
      page.getByRole('group', { name: `${alpha.fr} galerie` }),
      page.getByRole('navigation', { name: 'Navigation entre les projets' }),
    ]) {
      expect((await widths(wide))[0]).toBeGreaterThan(700)
    }
  })

  test('a journal entry stops at 700px too', async ({ page }) => {
    await page.goto(`/fr/journal/${journalEntries[0].slug}`)

    const blocks = textBlocks(page)
    await expect(blocks.first()).toBeAttached()
    expect(Math.max(...(await widths(blocks)))).toBeLessThanOrEqual(700)
  })

  test('the measure grows with an enlarged text', async ({ page }) => {
    await page.goto(projectPath)
    await page.addStyleTag({ content: 'html { font-size: 20px }' })

    // 43.75rem.
    await expect.poll(async () => (await widths(page.locator('.rich-text')))[0]).toBe(875)
  })

  test('the hero text follows the same measure', async ({ page, request }) => {
    const admin = await loginAsEditor(request)

    await admin.updateGlobal('hero', {
      _status: 'published',
      description: textToLexicalParagraphs('E2E hero description.'),
    })

    try {
      await page.goto('/fr')
      await page.addStyleTag({ content: 'html { font-size: 20px }' })

      const text = page.getByText('E2E hero description.')
      await expect(text).toHaveCSS('max-width', '875px')
    } finally {
      await admin.updateGlobal('hero', { _status: 'published', description: null })
    }
  })

  test('headings inside a text are sized for an article', async ({ page, request }) => {
    const admin = await loginAsEditor(request)
    const {
      docs: [project],
    } = await admin.find('projects', { slug: { equals: alpha.slug } })
    const update = (description: object, locale: 'fr' | 'en') =>
      admin.update('projects', project!.id, { description }, locale)

    try {
      // French opens on a h2 written in bold, as a converted paragraph is;
      // English opens on a h3.
      await update(
        richText(
          heading('h2', 'Le projet', 1),
          paragraph('Après le premier titre.'),
          heading('h2', 'Côté technique', 1),
          paragraph('Après le deuxième titre.'),
          heading('h3', 'Un détail'),
          paragraph('Après le sous-titre.'),
        ),
        'fr',
      )
      await update(richText(heading('h3', 'A detail'), paragraph('After the subheading.')), 'en')

      await page.goto(projectPath)

      const first = page.getByRole('heading', { level: 2, name: 'Le projet' })
      const second = page.getByRole('heading', { level: 2, name: 'Côté technique' })
      const third = page.getByRole('heading', { level: 3, name: 'Un détail' })

      expect.soft(await styles(first), 'h2 in first position').toMatchObject({
        fontSize: '24px',
        marginTop: '0px',
      })
      expect.soft(await styles(second), 'h2').toMatchObject({
        fontSize: '24px',
        letterSpacing: '-0.48px',
        lineHeight: '30px',
        marginBottom: '0px',
        marginTop: '48px',
      })
      expect.soft(await styles(third), 'h3').toMatchObject({
        fontSize: '20px',
        marginBottom: '0px',
        marginTop: '32px',
      })

      // 0.6em of the block itself.
      for (const text of ['Après le deuxième titre.', 'Après le sous-titre.']) {
        const after = await styles(page.getByText(text))

        expect
          .soft(parseFloat(after.marginTop), text)
          .toBeCloseTo(0.6 * parseFloat(after.fontSize), 1)
      }

      // The bold kept by a converted paragraph weighs no more than its title.
      const bold = await styles(second.locator('strong'))
      expect.soft(bold.fontWeight, 'bold in a h2').toBe((await styles(second)).fontWeight)

      await page.goto(`/en/projects/${alpha.slug}`)
      expect
        .soft(
          await styles(page.getByRole('heading', { level: 3, name: 'A detail' })),
          'h3 in first position',
        )
        .toMatchObject({ marginTop: '0px' })
    } finally {
      await update(textToLexicalParagraphs(`${alpha.fr} — description.`), 'fr')
      await update(textToLexicalParagraphs(`${alpha.en} — description.`), 'en')
    }
  })

  // ~1100 characters in one paragraph: 9 lines on a full-width card, which
  // shows them all, and 13 or more at 700px, which folds them. The server
  // render and the measured page have to agree, or the card folds at
  // hydration.
  test.describe('an experience that only folds at 700px', () => {
    const description = 'E2E experience, told at length. '.repeat(35).trim()

    const showDetails = (page: Page) => page.getByRole('button', { name: 'Voir le détail' })

    test('it is narrow and folded once measured', async ({ page, request }) => {
      const remove = await experienceWith(request, description)

      try {
        await page.goto('/fr')

        // Set by the measure, after hydration.
        await expect(page.locator('.timeline-details-body')).toHaveAttribute(
          'style',
          /--fold-height/,
        )
        expect
          .soft(Math.max(...(await widths(textBlocks(page)))), 'text width')
          .toBeLessThanOrEqual(700)
        // 'true' only comes from the measure; the server's guess says 'all'.
        await expect(page.locator('.timeline-details')).toHaveAttribute('data-foldable', 'true')
        await expect(showDetails(page)).toBeVisible()
      } finally {
        await remove()
      }
    })

    test.describe('before any script', () => {
      test.use({ javaScriptEnabled: false })

      test('it is already folded', async ({ page, request }) => {
        const remove = await experienceWith(request, description)

        try {
          await page.goto('/fr')

          await expect(showDetails(page)).toBeVisible()
        } finally {
          await remove()
        }
      })
    })
  })
})
