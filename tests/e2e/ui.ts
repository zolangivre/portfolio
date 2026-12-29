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

    return [name, ...name.querySelectorAll('*'), ...document.querySelectorAll('.hero-rise')]
      .filter(
        (element) => fadedOut(element) || getComputedStyle(element).color === 'rgba(0, 0, 0, 0)',
      )
      .map((element) => element.outerHTML)
  })
