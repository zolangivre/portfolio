import { expect, type Locator, type Page, test } from '@playwright/test'

import { longExperience } from './api'
import { media, projects } from './fixtures'

/**
 * Changing your mind while something is still moving: the last click counts,
 * at once, and the animation turns around from where it is. A click goes
 * through `page.mouse`: a locator waits for its target to hold still, which
 * is the one thing a visitor in a hurry doesn't do.
 */

const centre = async (page: Page, name: string) => {
  const box = (await page.getByRole('button', { exact: true, name }).first().boundingBox())!

  return [box.x + box.width / 2, box.y + box.height / 2] as const
}

/**
 * Plays view transitions five times slower, so that there is a middle to
 * interrupt on a machine that only draws a few frames a second (CI).
 */
const slowTransitions = (page: Page) =>
  page.addInitScript(() => {
    const start = document.startViewTransition.bind(document)

    document.startViewTransition = (update) => {
      const transition = start(update)

      transition.ready.then(
        () => {
          for (const animation of document.getAnimations()) {
            const effect = animation.effect as KeyframeEffect | null

            if (effect?.pseudoElement?.startsWith('::view-transition')) {
              animation.playbackRate = 0.2
            }
          }
        },
        () => {},
      )

      return transition
    }
  })

/** Resolves once a view transition's animation on `pseudo` is `progress` of the way (0–1). */
const midway = (page: Page, pseudo: string, progress: number) =>
  page.waitForFunction(
    ([target, part]) =>
      document.getAnimations().some(({ effect }) => {
        return (
          effect instanceof KeyframeEffect &&
          effect.pseudoElement === target &&
          (effect.getComputedTiming().progress ?? 0) >= part
        )
      }),
    [pseudo, progress] as const,
    { polling: 'raf' },
  )

const pseudoStyle = (page: Page, pseudo: string, property: 'clipPath' | 'width') =>
  page.evaluate(
    ([target, name]) => {
      const value = getComputedStyle(document.documentElement, target)[name]

      return parseFloat(value.replace('circle(', ''))
    },
    [pseudo, property] as const,
  )

test('the theme reveal turns around on the other theme', async ({ page }) => {
  await slowTransitions(page)
  await page.emulateMedia({ colorScheme: 'light' })
  await page.goto('/fr')

  const html = page.locator('html')
  const light = await centre(page, 'Thème clair')

  await page.mouse.click(...(await centre(page, 'Thème sombre')))
  await midway(page, '::view-transition-new(root)', 0.3)
  await page.mouse.click(...light)

  // Chosen on the click; the circle is still closing.
  await expect.poll(() => page.evaluate(() => localStorage.getItem('theme'))).toBe('light')
  await expect(html).toHaveAttribute('data-theme-transition')

  const radius = await pseudoStyle(page, '::view-transition-new(root)', 'clipPath')

  expect(radius).toBeLessThan(140)

  await expect(html).not.toHaveAttribute('data-theme-transition')
  await expect(html).toHaveClass(/\blight\b/)
  await expect(html).not.toHaveClass(/\bdark\b/)
})

test('a header link answers during a page change', async ({ page }) => {
  await slowTransitions(page)
  await page.goto(`/fr/projects/${projects[1].slug}`)

  const link = page
    .getByRole('navigation', { name: 'Navigation principale' })
    .getByRole('link', { name: 'Contact' })
  const box = (await link.boundingBox())!

  await page.locator(`a[href="/fr/projects/${projects[2].slug}"]`).last().click()
  await page.waitForFunction(
    () => document.documentElement.matches(':active-view-transition'),
    null,
    { polling: 'raf' },
  )
  await page.mouse.click(box.x + box.width / 2, box.y + box.height / 2)

  await expect(page).toHaveURL(/\/fr#contact$/)
})

for (const [name, path] of [
  ['Voir tous les projets →', '/fr/projects'],
  ['Voir tout le journal →', '/fr/journal'],
] as const) {
  test(`« ${name} » slides to a page already filled, with no card flying`, async ({ page }) => {
    await slowTransitions(page)
    await page.goto('/fr')
    await page.getByRole('link', { name }).click()
    await page.waitForFunction(
      () => document.documentElement.matches(':active-view-transition'),
      null,
      { polling: 'raf' },
    )
    await expect(page).toHaveURL(path)

    const seen = await page.evaluate(() => {
      const names = document
        .getAnimations()
        .map(({ animationName, effect }: Animation & { animationName?: string }) => [
          (effect as KeyframeEffect | null)?.pseudoElement ?? '',
          animationName ?? '',
        ])

      return {
        flying: names.filter(([pseudo]) => pseudo.includes('-media-')),
        hidden: [...document.querySelectorAll('main h1, main h3')].filter(
          (heading) => !heading.checkVisibility({ opacityProperty: true }),
        ).length,
        slides: names.some(([, animation]) => animation === 'vt-slide-in'),
      }
    })

    expect(seen).toStrictEqual({ flying: [], hidden: 0, slides: true })
  })
}

test('back on the home page, the header stays over it and the device over its card', async ({
  page,
}) => {
  await slowTransitions(page)
  await page.goto('/fr')
  await page.locator(`#project-${projects[1].slug} a[data-card-link]`).first().click()
  await expect(page.locator('h1').first()).toHaveText(projects[1].fr)
  await expect(page.locator('html:active-view-transition')).toHaveCount(0)

  const device = `project-media-${projects[1].slug}`

  await page.getByRole('link', { name: '← Retour à l’accueil' }).click()
  await midway(page, `::view-transition-group(${device})`, 0.1)

  // What only the new page has comes last, so on top at an equal z-index.
  const [header, media, others] = await page.evaluate((name) => {
    const layer = (pseudo: string) =>
      Number(getComputedStyle(document.documentElement, pseudo).zIndex) || 0
    const slides = document
      .getAnimations()
      .map(({ effect }) => (effect as KeyframeEffect | null)?.pseudoElement ?? '')
      .filter((pseudo) => pseudo.startsWith('::view-transition-new(') && !pseudo.includes(name))

    return [
      layer('::view-transition-group(site-header)'),
      layer(`::view-transition-group(${name})`),
      slides.map((pseudo) => layer(pseudo.replace('-new(', '-group('))),
    ] as const
  }, device)

  expect(others.length).toBeGreaterThan(0)
  expect(header).toBeGreaterThan(media)
  expect(media).toBeGreaterThan(Math.max(...others))
})

test('the header answers at once while the next page is loading', async ({ page }) => {
  let release = () => {}
  const held = new Promise<void>((resolve) => {
    release = resolve
  })

  // A slow connection, prefetches included.
  await page.route(
    (url) => url.pathname === '/fr/journal' && url.searchParams.has('_rsc'),
    async (route) => {
      await held
      await route.continue()
    },
  )
  await page.goto('/fr/projects')

  const link = page
    .getByRole('navigation', { name: 'Navigation principale' })
    .getByRole('link', { name: 'Journal' })
  const offset = () =>
    link.evaluate((element) => {
      const line = document.querySelector('.site-nav-indicator')!.getBoundingClientRect()

      return Math.abs(line.left - element.getBoundingClientRect().left)
    })

  await link.click()
  await expect.poll(offset).toBeLessThan(2)
  await expect(page.locator('.route-progress')).toHaveCSS('opacity', '1')
  await expect(page).toHaveURL('/fr/projects')

  release()
  await expect(page).toHaveURL('/fr/journal')
  await expect(page.locator('.route-progress')).toHaveCSS('opacity', '0')
  expect(await offset()).toBeLessThan(2)
})

test.describe('the lightbox', () => {
  const photo = '::view-transition-group(gallery-photo)'
  const lightbox = (page: Page) => page.getByRole('dialog')

  test.beforeEach(async ({ page }) => {
    await slowTransitions(page)
    await page.goto(`/fr/projects/${projects[0].slug}`)

    const tile = page.getByRole('button', { exact: true, name: media.galleryFirst })

    await tile.scrollIntoViewIfNeeded()
    // Its own entrance is over: it no longer moves.
    await expect
      .poll(() => tile.evaluate((element) => getComputedStyle(element.parentElement!).opacity))
      .toBe('1')
  })

  test('closed while opening, the photo sets off from where it is', async ({ page }) => {
    await page.mouse.click(...(await centre(page, media.galleryFirst)))
    await midway(page, photo, 0.3)

    const before = await pseudoStyle(page, photo, 'width')

    await page.keyboard.press('Escape')
    await page.waitForFunction(() => document.documentElement.dataset.galleryTransition === 'close')
    await midway(page, photo, 0)

    // The tile is under 400px wide: snapping home would read that at once.
    expect(await pseudoStyle(page, photo, 'width')).toBeGreaterThan(before * 0.6)

    await expect(lightbox(page)).toHaveCount(0)
    await expect(page.locator('html')).not.toHaveAttribute('data-gallery-transition')
    await expect(page.getByRole('button', { name: media.galleryFirst })).toBeFocused()
  })

  test('another photo opens while the last one is closing', async ({ page }) => {
    const second = await centre(page, media.gallerySecond)

    await page.mouse.click(...(await centre(page, media.galleryFirst)))
    await expect(lightbox(page)).toBeVisible()
    await expect(page.locator('html')).not.toHaveAttribute('data-gallery-transition')

    await page.keyboard.press('Escape')
    await midway(page, photo, 0.1)
    await page.mouse.click(...second)

    await expect(page.locator('html')).not.toHaveAttribute('data-gallery-transition')
    // Still there once the first one's closing timer has fired.
    await page.waitForTimeout(400)
    await expect(
      lightbox(page).locator('.yarl__slide_current').getByAltText(media.gallerySecond),
    ).toBeVisible()
  })
})

test.describe('the menu of a phone', () => {
  test.use({ viewport: { height: 844, width: 390 } })

  const drawer = (page: Page) => page.locator('.site-header-nav')
  const left = (page: Page) => drawer(page).evaluate((nav) => nav.getBoundingClientRect().left)

  test('is caught by a press while it slides', async ({ page }) => {
    await page.goto('/fr')
    await page.getByRole('button', { name: 'Ouvrir le menu' }).click()
    await expect.poll(() => left(page)).toBe(70)

    await page.mouse.click(...(await centre(page, 'Fermer le menu')))
    await expect.poll(() => left(page), { intervals: [10] }).toBeGreaterThan(90)
    await page.mouse.move(385, 700)
    await page.mouse.down()

    // The frame already on its way when the press came.
    await page.waitForTimeout(100)

    const held = await left(page)

    await page.waitForTimeout(150)
    expect(Math.abs((await left(page)) - held)).toBeLessThan(2)

    // Let go without a drag, it carries on to where it was going.
    await page.mouse.up()
    await expect(drawer(page)).toBeHidden()
  })

  test('comes back from the opacity it has, with reduced motion', async ({ page }) => {
    await page.emulateMedia({ reducedMotion: 'reduce' })
    await page.goto('/fr')

    const button = await centre(page, 'Ouvrir le menu')
    const opacity = () => drawer(page).evaluate((nav) => Number(getComputedStyle(nav).opacity))

    await page.mouse.click(...button)
    await expect.poll(opacity).toBe(1)

    // Reads every frame from the second click on: it never drops to nothing.
    const lowest = await page.evaluate(async () => {
      const nav = document.querySelector('.site-header-nav')!
      const toggle = document.querySelector<HTMLElement>('.nav-toggle')!
      const read = () => Number(getComputedStyle(nav).opacity)
      const frame = () => new Promise(requestAnimationFrame)

      toggle.click()

      while (read() > 0.7) {
        await frame()
      }

      const from = read()

      toggle.click()

      let min = 1

      while (read() < 1) {
        min = Math.min(min, read())
        await frame()
      }

      return min / from
    })

    expect(lowest).toBeGreaterThan(0.5)
    await expect(drawer(page)).toBeVisible()
  })
})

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

    // Stopped by what shows, not by the clock: CI draws about ten frames a
    // second, and 200ms in, the fade had only just started there.
    let during = read()

    for (const start = performance.now(); during >= 0.5 && performance.now() - start < 2000;) {
      await wait(20)
      during = read()
    }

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

// The router writes the address once the page is ready, just before or just
// after an early click, and a second click replaces the first: each makes the
// browser report an abandoned navigation, while the new page is on its way.
for (const [name, order] of [
  ['just after the router writes the address', ['router', 'click']],
  ['just before the router writes the address', ['click', 'router']],
  ['clicked twice', ['click', 'click']],
] as const) {
  test(`a language change ${name} still fades the page out`, async ({ page }) => {
    await page.goto('/fr')
    await page.route(/\/en$/, () => {})

    const lowest = await page.evaluate(async (steps) => {
      const main = document.getElementById('main-content')!
      const link = document.querySelector<HTMLElement>('.language-switcher-item[hreflang="en"]')!
      let min = 1

      for (const step of steps) {
        if (step === 'router') {
          history.replaceState(history.state, '', location.href)
        } else {
          link.click()
        }
      }

      // Under the 2.5s after which a page still waiting is shown again. Not by
      // the frame: WebKit gives none to a page that is being left.
      for (const start = performance.now(); min >= 0.5 && performance.now() - start < 2000;) {
        await new Promise((resolve) => setTimeout(resolve, 20))
        min = Math.min(min, Number(getComputedStyle(main).opacity))
      }

      window.stop()

      return min
    }, order)

    expect(lowest).toBeLessThan(0.5)
  })
}

// Each tap used to start from a made-up speed: the height stood still for half
// a second, then snowballed to hundreds of thousands of pixels.
test('the details of an experience turn around, tap after tap', async ({ page, request }) => {
  await page.setViewportSize({ height: 844, width: 390 })

  const remove = await longExperience(request)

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
    await remove()
  }
})

/**
 * Clicks the details button, then reads the fade, the height and the mask of
 * the text on every frame. Only the fade's own transition is slowed, to `rate`,
 * so that a machine drawing few frames still sees its middle: a longer
 * `transition-duration` set from here would create the transition under test.
 */
const followFade = (toggle: Locator, rate: number) =>
  toggle.evaluate(async (button: HTMLElement, playbackRate) => {
    const body = button.previousElementSibling as HTMLElement
    const frames: { fade: number; height: number; mask: string }[] = []

    button.click()

    for (const start = performance.now(); performance.now() - start < 2000;) {
      for (const animation of body.getAnimations()) {
        if (animation instanceof CSSTransition && animation.transitionProperty === '--fold-fade') {
          animation.playbackRate = playbackRate
        }
      }

      await new Promise(requestAnimationFrame)

      const style = getComputedStyle(body)

      frames.push({
        fade: parseFloat(style.getPropertyValue('--fold-fade')),
        height: body.offsetHeight,
        mask: style.maskImage,
      })
    }

    return frames
  }, rate)

const fadeOf = (toggle: Locator) =>
  toggle.evaluate((button) =>
    getComputedStyle(button.previousElementSibling!).getPropertyValue('--fold-fade'),
  )

test.describe('the fade at the foot of a folded experience', () => {
  let remove: () => Promise<void>

  test.beforeEach(async ({ request }) => {
    remove = await longExperience(request)
  })

  test.afterEach(async () => {
    await remove()
  })

  /** The phone-width home page, hydrated, with the folded text on screen. */
  const open = async (page: Page) => {
    await page.setViewportSize({ height: 844, width: 390 })
    await page.goto('/fr')

    const toggle = page.locator('.timeline-details-toggle').first()
    const body = page.locator('.timeline-details-body').first()

    await toggle.scrollIntoViewIfNeeded()
    // Set by the first measure: the button answers from here on.
    await expect(body).toHaveAttribute('style', /--fold-height/)

    const fold = await body.evaluate((element) =>
      parseFloat(element.style.getPropertyValue('--fold-height')),
    )

    return { body, fold, toggle }
  }

  const between = ({ fade }: { fade: number }) => fade > 0 && fade < 40

  test('dissolves and returns on the click, while the height still moves', async ({ page }) => {
    const { body, fold, toggle } = await open(page)
    const restMask = await body.evaluate((element) => getComputedStyle(element).maskImage)

    // 40px and not 2.5rem: the property is registered, so it can be a transition.
    expect(await fadeOf(toggle)).toBe('40px')
    expect(restMask).toContain('linear-gradient')

    // Opening: a second of fade.
    const opening = await followFade(toggle, 0.2)
    const dissolving = opening.filter(between)

    expect(dissolving.length).toBeGreaterThan(0)
    // It starts on the click, not once the height has arrived.
    expect(dissolving[0].height).toBeLessThan(opening.at(-1)!.height - 1)
    // The mask on screen follows the length, it isn't dropped on the click.
    expect(dissolving[0].mask).toContain('linear-gradient')
    expect(dissolving[0].mask).not.toBe(restMask)
    expect(opening.at(-1)!.fade).toBe(0)

    // Closing: 400ms of fade, still well short of the height's spring.
    const closing = await followFade(toggle, 0.5)

    expect(closing.filter(between).length).toBeGreaterThan(0)
    expect(
      closing.filter(
        ({ fade, height, mask }) => fade === 40 && height > fold + 1 && mask === restMask,
      ).length,
    ).toBeGreaterThan(0)
    expect(closing.at(-1)).toEqual({ fade: 40, height: fold, mask: restMask })
  })

  test('turns around from the value on screen', async ({ page }) => {
    const { toggle } = await open(page)

    const { after, before, expanded } = await toggle.evaluate(async (button: HTMLElement) => {
      const body = button.previousElementSibling as HTMLElement
      const read = () => parseFloat(getComputedStyle(body).getPropertyValue('--fold-fade'))
      let before = NaN

      button.click()

      for (const start = performance.now(); performance.now() - start < 2000;) {
        for (const animation of body.getAnimations()) {
          if (animation instanceof CSSTransition) {
            animation.playbackRate = 0.2
          }
        }

        await new Promise(requestAnimationFrame)
        before = read()

        if (before < 30) {
          break
        }
      }

      button.click()
      // React renders the click; no frame is drawn in between.
      await Promise.resolve()

      return { after: read(), before, expanded: button.ariaExpanded }
    })

    // The second click is rendered: `after` is the fade on its way back.
    expect(expanded).toBe('false')
    expect(before).toBeGreaterThan(0)
    expect(before).toBeLessThan(30)
    expect(Math.abs(after - before)).toBeLessThan(5)
    await expect.poll(() => fadeOf(toggle)).toBe('40px')
  })

  test('still fades with reduced motion, without moving', async ({ page }) => {
    await page.emulateMedia({ reducedMotion: 'reduce' })

    const { fold, toggle } = await open(page)
    const opening = await followFade(toggle, 0.2)
    const full = opening.at(-1)!.height

    expect(full).toBeGreaterThan(fold)
    // The height switches at once: every frame has the final one.
    expect(opening.filter(({ height }) => height !== full)).toEqual([])
    expect(opening.filter(between).length).toBeGreaterThan(0)

    const closing = await followFade(toggle, 0.2)

    expect(closing.filter(({ height }) => height !== fold)).toEqual([])
    expect(closing.filter(between).length).toBeGreaterThan(0)
  })

  test('is there from the first paint, without fading in', async ({ page }) => {
    await page.addInitScript(() => {
      document.addEventListener(
        'transitionrun',
        ({ propertyName }) => {
          if (propertyName === '--fold-fade') {
            document.documentElement.dataset.fadeRan = 'true'
          }
        },
        true,
      )
    })

    const { toggle } = await open(page)

    expect(await fadeOf(toggle)).toBe('40px')
    await expect(page.locator('html')).not.toHaveAttribute('data-fade-ran')
  })
})
