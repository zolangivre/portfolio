import { expect, test, type Page } from '@playwright/test'

import { longExperience, projectLogo } from './api'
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

  // Back where the visit to the series started from, on this project's card.
  await page.getByRole('link', { name: '← Retour à l’accueil' }).click()
  await expect(page).toHaveURL('/fr#projects')
  await expect(page.locator(`#project-${alpha.slug}`)).toBeInViewport()
})

test('« back to projects » lands on a card further down the list', async ({ page }) => {
  await page.goto(`/fr/projects/${gamma.slug}`)
  await page.getByRole('link', { name: '← Retour aux projets' }).click()

  await expect(page).toHaveURL(`/fr/projects#project-${gamma.slug}`)
  await expect(page.locator(`#project-${gamma.slug}`)).toBeInViewport()
})

/**
 * Going back leads to where the visitor was: the page they came from, as far
 * down as they left it, with the same filter.
 */
test.describe('the way back', () => {
  const backHome = (page: Page) => page.getByRole('link', { name: '← Retour à l’accueil' })
  const scrollY = (page: Page) => page.evaluate(() => Math.round(window.scrollY))

  /** Whether an element is where it will stay: nothing around it is faded or moved. */
  const hasSettled = (element: Element) => {
    for (let node: Element | null = element; node; node = node.parentElement) {
      const { opacity, transform } = getComputedStyle(node)

      if (opacity !== '1' || transform !== 'none') {
        return false
      }
    }

    return true
  }

  /**
   * Follows a home button once its entrance is over, and says how far down the
   * page was on the click itself. Clicked while the button still rises, WebKit
   * can move the page with it (scroll anchoring) after that position is read.
   */
  const leaveHome = async (page: Page, name: string) => {
    const button = page.getByRole('link', { name })

    await button.scrollIntoViewIfNeeded()
    await expect.poll(() => button.evaluate(hasSettled)).toBe(true)
    await page.evaluate(() => {
      document.addEventListener(
        'click',
        () => {
          document.documentElement.dataset.leftAt = String(Math.round(window.scrollY))
        },
        { capture: true, once: true },
      )
    })
    await button.click()
    await expect(page.getByRole('heading', { level: 1 })).toBeVisible()

    return page.evaluate(() => Number(document.documentElement.dataset.leftAt))
  }

  for (const [name, path, hash] of [
    ['Voir tous les projets →', '/fr/projects', '#projects'],
    ['Voir tout le journal →', '/fr/journal', '#journal'],
  ] as const) {
    test(`from ${path}, home is where it was left`, async ({ page }) => {
      await page.goto('/fr')
      const left = await leaveHome(page, name)

      await expect(page).toHaveURL(path)
      expect(left).toBeGreaterThan(300)
      await backHome(page).click()

      await expect(page).toHaveURL(`/fr${hash}`)
      await expect.poll(() => scrollY(page)).toBeGreaterThan(left - 5)
      expect(await scrollY(page)).toBeLessThan(left + 5)
    })

    test(`from ${path} opened directly, home opens on its section`, async ({ page }) => {
      await page.goto(path)
      await backHome(page).click()

      await expect(page).toHaveURL(`/fr${hash}`)
      await expect(page.locator(hash)).toBeInViewport()
    })
  }

  // The page used to scroll along when an experience took its height, measured
  // once the page was back and already in place: it jumped, then came back.
  test('home does not jump on the way back, under a folded experience', async ({
    page,
    request,
  }) => {
    const remove = await longExperience(request)

    try {
      await page.goto('/fr')
      await expect(page.getByRole('heading', { name: 'E2E position' }).first()).toBeAttached()
      const left = await leaveHome(page, 'Voir tout le journal →')

      await expect(page).toHaveURL('/fr/journal')
      // Every position the home page takes from here on.
      await page.evaluate(() => {
        const { dataset } = document.documentElement

        window.addEventListener('scroll', () => {
          if (window.location.pathname === '/fr') {
            dataset.positions = `${dataset.positions ?? ''}${Math.round(window.scrollY)} `
          }
        })
      })
      await backHome(page).click()

      await expect(page).toHaveURL('/fr#journal')
      await expect(page.locator('html:active-view-transition')).toHaveCount(0, { timeout: 15_000 })
      const positions = await page.evaluate(() => document.documentElement.dataset.positions ?? '')
      expect([...new Set(positions.trim().split(' '))]).toEqual([String(left)])
    } finally {
      await remove()
    }
  })

  test('from a project opened in the list, is the list', async ({ page }) => {
    await page.goto('/fr/projects')
    await page.locator(`#project-${gamma.slug}`).getByRole('link').first().click()
    await expect(page).toHaveURL(`/fr/projects/${gamma.slug}`)

    await expect(backHome(page)).toHaveCount(0)
    await page.getByRole('link', { name: '← Retour aux projets' }).click()
    await expect(page.locator(`#project-${gamma.slug}`)).toBeInViewport()
  })

  test('keeps the filter of the list, that a header link resets', async ({ page }) => {
    const [, travel] = journalEntries
    const filter = page.getByRole('button', { name: travel.categoryName })
    const open = () => page.getByRole('link', { name: new RegExp(travel.fr) }).click()

    await page.goto('/fr/journal')
    await filter.click()
    await open()
    await page.getByRole('link', { name: '← Retour au journal' }).click()
    await expect(filter).toHaveAttribute('aria-pressed', 'true')

    await open()
    await expect(page).toHaveURL(`/fr/journal/${travel.slug}`)
    await page.goBack()
    await expect(filter).toHaveAttribute('aria-pressed', 'true')

    await open()
    await expect(page).toHaveURL(`/fr/journal/${travel.slug}`)
    await openMenuIfCollapsed(page)
    await primaryNav(page).getByRole('link', { name: 'Journal', exact: true }).click()
    await expect(page).toHaveURL('/fr/journal')
    await expect(filter).toHaveAttribute('aria-pressed', 'false')
  })

  test('on a phone, finds the row of projects on the card it left from', async ({ page }) => {
    await page.setViewportSize({ height: 844, width: 390 })
    await page.goto('/fr')

    const card = page.locator(`#project-${beta.slug}`)
    const dot = page.locator('#projects').getByRole('button', { exact: true, name: beta.fr })

    await dot.click()
    await expect(dot).toHaveAttribute('aria-current', 'true')
    await card.getByRole('link', { name: 'Voir le projet →' }).click()
    await expect(page).toHaveURL(`/fr/projects/${beta.slug}`)
    await backHome(page).click()

    await expect(page).toHaveURL('/fr#projects')
    await expect(dot).toHaveAttribute('aria-current', 'true')
    // Half: the next card's sliver doesn't count.
    await expect(card).toBeInViewport({ ratio: 0.5 })
  })

  // A step back between two sections used to pass for one to the next page.
  test('within the home page leaves the next page alone', async ({ page }) => {
    await page.setViewportSize({ height: 500, width: 390 })
    await page.goto('/fr')
    await leaveHome(page, 'Voir tout le journal →')
    await page.evaluate(() => window.scrollTo({ behavior: 'instant', top: 300 }))
    await page.evaluate(() => new Promise((done) => setTimeout(done, 300)))
    await page.goBack()
    await expect(page).toHaveURL('/fr')

    await openMenuIfCollapsed(page)
    await primaryNav(page).getByRole('link', { name: 'Contact', exact: true }).click()
    await expect(page).toHaveURL('/fr#contact')
    await page.goBack()
    await expect(page).toHaveURL('/fr')

    await leaveHome(page, 'Voir tout le journal →')
    await expect(page).toHaveURL('/fr/journal')
    expect(await scrollY(page)).toBeLessThan(5)
  })
})

// Plan 034: nothing enters again on a page come back to, the title included.
test('a project come back to through history shows its whole title at once', async ({
  page,
  request,
}) => {
  const remove = await projectLogo(request)

  try {
    await page.goto('/fr/projects')
    await page.locator(`#project-${alpha.slug}`).getByRole('link').first().click()
    await expect(page).toHaveURL(`/fr/projects/${alpha.slug}`)
    await expect(page.getByRole('heading', { level: 1, name: alpha.fr })).toBeVisible()
    await page.goBack()
    await expect(page).toHaveURL('/fr/projects')
    await expect(page.getByRole('heading', { level: 1, name: 'Tous les projets' })).toBeVisible()

    // Read the header the moment it lands in the page, not once it has had the
    // time to finish an entrance.
    await page.evaluate((title) => {
      const observer = new MutationObserver(() => {
        const heading = document.querySelector(`article h1[aria-label="${title}"]`)

        if (!heading) {
          return
        }
        observer.disconnect()

        const article = heading.closest('article')!
        const back = [...article.querySelectorAll('a')].find((link) =>
          link.textContent!.trim().startsWith('←'),
        )!
        const logos = [...article.querySelectorAll('img[alt=""]')].filter(
          (image) => image.getClientRects().length > 0,
        )
        const header = [back, heading, ...heading.querySelectorAll('*'), ...logos]
        const hidden = header.filter((element) => {
          for (let node: Element | null = element; node; node = node.parentElement) {
            if (getComputedStyle(node).opacity !== '1') {
              return true
            }
          }

          // next/image paints its own `color: transparent`, to hide the alt text.
          return element.tagName !== 'IMG' && getComputedStyle(element).color === 'rgba(0, 0, 0, 0)'
        })
        // On the header, around it, or inside it.
        const animations = document.getAnimations().flatMap(({ effect }) => {
          const { pseudoElement, target } = effect as KeyframeEffect
          const inHeader =
            target &&
            !pseudoElement?.startsWith('::view-transition') &&
            header.some(
              (element) => element.contains(target) || (!pseudoElement && target.contains(element)),
            )

          return inHeader ? [effect!.getComputedTiming().endTime === Infinity] : []
        })

        document.documentElement.dataset.landed = JSON.stringify({
          blinking: animations.filter(Boolean).length,
          entering: animations.filter((endless) => !endless).length,
          hidden: hidden.map((element) => element.outerHTML),
          logos: logos.length,
        })
      })

      observer.observe(document.body, { childList: true, subtree: true })
    }, alpha.fr)

    await page.goForward()
    await expect(page).toHaveURL(`/fr/projects/${alpha.slug}`)

    const html = page.locator('html')

    await expect(html).toHaveAttribute('data-landed')
    const landed = JSON.parse((await html.getAttribute('data-landed'))!)

    expect(landed.hidden).toEqual([])
    expect(landed.logos).toBe(1)
    expect(landed.entering, 'animations playing an entrance').toBe(0)
    // The cursor after the last letter.
    expect(landed.blinking).toBe(1)
  } finally {
    await remove()
  }
})

/**
 * Safari once left the page going away opaque over the one arriving, from the
 * second slide on: it took the exit of a page that had slid in for played.
 */
test('a page that slid in slides out in its turn', async ({ page }) => {
  // Whether each transition, as it starts, has a page sliding out.
  await page.addInitScript(() => {
    const start = document.startViewTransition.bind(document)

    document.startViewTransition = (update) => {
      const transition = start(update)

      transition.ready.then(
        () => {
          const sliding = (half: string, name: string) =>
            document.getAnimations().flatMap((animation) => {
              const { pseudoElement } = animation.effect as KeyframeEffect
              const prefix = `::view-transition-${half}(`

              return pseudoElement?.startsWith(prefix) &&
                (animation as CSSAnimation).animationName === name
                ? [pseudoElement.slice(prefix.length, -1)]
                : []
            })
          const arriving = sliding('new', 'vt-slide-in')
          // Safari can animate the half a page doesn't have: that one, with
          // both, isn't leaving.
          const leaving = sliding('old', 'vt-slide-out').filter((page) => !arriving.includes(page))
          const { dataset } = document.documentElement

          dataset.slidesOut = `${dataset.slidesOut ?? ''}${leaving.length > 0 ? 'yes ' : 'no '}`
        },
        () => {},
      )

      return transition
    }
  })

  const html = page.locator('html')
  const transitionOver = () =>
    expect(page.locator('html:active-view-transition')).toHaveCount(0, { timeout: 15_000 })

  await page.goto('/fr')
  await page.getByRole('link', { name: 'Voir tous les projets →' }).click()
  await expect(page).toHaveURL('/fr/projects')
  await expect(html).toHaveAttribute('data-slides-out', 'yes ', { timeout: 15_000 })
  await transitionOver()

  await page.getByRole('link', { name: '← Retour à l’accueil' }).click()
  await expect(page).toHaveURL('/fr#projects')
  await expect(html).toHaveAttribute('data-slides-out', 'yes yes ', { timeout: 15_000 })
  await transitionOver()

  await page.getByRole('link', { name: 'Voir tout le journal →' }).click()
  await expect(page).toHaveURL('/fr/journal')
  await expect(html).toHaveAttribute('data-slides-out', 'yes yes yes ', { timeout: 15_000 })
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
