import { expect, test } from '@playwright/test'

import { textToLexicalParagraphs } from '../../src/lib/richText'
import { loginAsEditor } from './api'

/**
 * Changing your mind while something is still moving: the last click counts,
 * at once, and the animation turns around from where it is. A click goes
 * through `page.mouse`: a locator waits for its target to hold still, which
 * is the one thing a visitor in a hurry doesn't do.
 */

test('a language change that is stopped gives the page back', async ({ page }) => {
  await page.goto('/fr')
  // A connection that stalls: the new page never arrives.
  await page.route(/\/en$/, () => {})

  // From inside the page: Playwright's own calls wait for the navigation.
  const opacity = await page.evaluate(async () => {
    const main = document.getElementById('main-content')!
    const read = () => Number(getComputedStyle(main).opacity)
    const wait = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms))

    document.querySelector<HTMLElement>('.language-switcher-item[hreflang="en"]')!.click()
    await wait(200)

    const during = read()

    window.stop()

    // At once where the browser reports it; Safari's fallback is a timer.
    for (let waited = 0; read() < 1 && waited < 5000; waited += 100) {
      await wait(100)
    }

    return { after: read(), during }
  })

  expect(opacity.during).toBeLessThan(0.5)
  expect(opacity.after).toBe(1)
})

// Each tap used to start from a made-up speed: the height stood still for half
// a second, then snowballed to hundreds of thousands of pixels.
test('the details of an experience turn around, tap after tap', async ({ page, request }) => {
  await page.setViewportSize({ height: 844, width: 390 })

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

  try {
    await page.goto('/fr')

    const toggle = page.locator('.timeline-details-toggle').first()

    await toggle.scrollIntoViewIfNeeded()

    // Five taps, one every 150ms, and the tallest it gets in any frame.
    const { full, tallest } = await toggle.evaluate(async (button: HTMLElement) => {
      const body = button.previousElementSibling as HTMLElement
      const wait = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms))
      const full = body.scrollHeight
      let tallest = 0
      let watching = true

      const watch = () => {
        tallest = Math.max(tallest, body.getBoundingClientRect().height)

        if (watching) {
          requestAnimationFrame(watch)
        }
      }

      watch()

      for (let tap = 0; tap < 5; tap += 1) {
        button.click()
        await wait(150)
      }

      await wait(1000)
      watching = false

      return { full, tallest }
    })

    expect(tallest).toBeLessThanOrEqual(full + 1)
    // An odd number of taps from closed: open.
    await expect(toggle).toHaveAttribute('aria-expanded', 'true')
    await expect
      .poll(() => toggle.evaluate((button) => button.previousElementSibling!.clientHeight))
      .toBe(full)
  } finally {
    await admin.remove('experiences', experience.id)
    await admin.remove('companies', company.id)
  }
})
