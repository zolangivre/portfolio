import { expect, type Page } from '@playwright/test'

/**
 * Below 880px the header links and controls sit in a drawer behind the menu
 * button. Opens it when that's the layout, so a spec can run on desktop and
 * mobile alike.
 */
export async function openMenuIfCollapsed(page: Page) {
  const toggle = page.getByRole('button', { name: 'Ouvrir le menu' })

  if (await toggle.isVisible()) {
    await toggle.click()
    await expect(page.getByRole('button', { name: 'Fermer le menu' })).toHaveAttribute(
      'aria-expanded',
      'true',
    )
  }
}

export const primaryNav = (page: Page) =>
  page.getByRole('navigation', { name: 'Navigation principale' })

/**
 * What is still hidden in the home page's hero: faded out (itself or a parent),
 * or a letter of the name not typed yet. Empty once its entrance is over.
 */
export const hiddenInHero = (page: Page) =>
  page.evaluate(() => {
    const fadedOut = (element: Element) => {
      for (let node: Element | null = element; node; node = node.parentElement) {
        if (getComputedStyle(node).opacity !== '1') {
          return true
        }
      }

      return false
    }
    const name = document.querySelector('#hero-title')!
    const rising = [...document.querySelectorAll('.hero-section .rise')]
    const hidden = [name, ...name.querySelectorAll('*'), ...rising]
      .filter(
        (element) => fadedOut(element) || getComputedStyle(element).color === 'rgba(0, 0, 0, 0)',
      )
      .map((element) => element.outerHTML)

    // Looking at nothing would pass: the hero always has something rising.
    return rising.length > 0 ? hidden : [...hidden, 'no .rise in the hero']
  })

/**
 * The same for the header of a project or journal page: its back link, its
 * title and letters, and the logo next to them when `logo` says there is one.
 */
export const hiddenInHeader = (page: Page, { logo = false } = {}) =>
  page.evaluate((logo) => {
    const fadedOut = (element: Element) => {
      for (let node: Element | null = element; node; node = node.parentElement) {
        if (getComputedStyle(node).opacity !== '1') {
          return true
        }
      }

      return false
    }
    const article = document.querySelector('article')!
    const back = [...article.querySelectorAll('a')].find((link) =>
      link.textContent!.trim().startsWith('←'),
    )
    const title = article.querySelector('h1')
    // The only decorative images of the article; one of the two places shows.
    const logos = [...article.querySelectorAll('img[alt=""]')].filter(
      (image) => image.getClientRects().length > 0,
    )
    const missing = [
      back ? null : 'no back link',
      title?.querySelector('.typed-letter') ? null : 'no typed letters in the h1',
      logos.length === (logo ? 1 : 0) ? null : `${logos.length} logos shown`,
    ].filter((problem) => problem !== null)
    const hidden = [back, title, ...(title?.querySelectorAll('*') ?? []), ...logos]
      .filter((element) => element !== undefined && element !== null)
      .filter(
        (element) =>
          fadedOut(element) ||
          // next/image paints its own `color: transparent`, to hide the alt text.
          (element.tagName !== 'IMG' && getComputedStyle(element).color === 'rgba(0, 0, 0, 0)'),
      )
      .map((element) => element.outerHTML)

    return [...missing, ...hidden]
  }, logo)
