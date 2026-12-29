import { expect, test, type Page } from '@playwright/test'

import { hero, journalEntries, projects } from './fixtures'
import { hiddenInHero } from './ui'

/**
 * What the first paint of the home page promises (plan 010): the hero is
 * plain server HTML plus CSS, so it ends up complete without any JavaScript,
 * and the colour-scheme client hint only the admin reads isn't asked for on
 * the public pages.
 */

const locales = ['fr', 'en'] as const

/** The typed name's letters: the childless elements of the h1 that hold text. */
const letters = (page: Page) =>
  page.locator('#hero-title').locator('*:not(:has(*))').filter({ hasText: /\S/ })

const nonSpaceLength = (text: string) => [...text.replace(/\s/g, '')].length

test.describe('hero without JavaScript', () => {
  test.use({ javaScriptEnabled: false })

  for (const locale of locales) {
    test(`/${locale}: every letter of the name ends up visible`, async ({ page }) => {
      await page.goto(`/${locale}`)

      await expect(letters(page)).toHaveCount(nonSpaceLength(hero[locale]))

      // Transparent until typed, each in its turn: auto-retrying lets the
      // typing finish without a fixed wait.
      for (const letter of await letters(page).all()) {
        await expect(letter).toBeVisible()
        await expect(letter).not.toHaveCSS('color', 'rgba(0, 0, 0, 0)')
      }
      await expect(page.locator('#hero-title')).toHaveAccessibleName(hero[locale])
    })

    test(`/${locale}: the whole hero settles fully opaque and visible`, async ({ page }) => {
      await page.goto(`/${locale}`)

      await expect.poll(() => hiddenInHero(page)).toEqual([])
    })
  }
})

test.describe('hero with reduced motion and no JavaScript', () => {
  test.use({ javaScriptEnabled: false, reducedMotion: 'reduce' })

  for (const locale of locales) {
    test(`/${locale}: the name is complete at once, with nothing animating`, async ({ page }) => {
      await page.goto(`/${locale}`, { waitUntil: 'domcontentloaded' })

      // Read the styles right away, no waiting: the name has to be complete
      // already, not become complete.
      const state = await page.evaluate(() => {
        const heading = document.querySelector('#hero-title')!
        const leaves = [...heading.querySelectorAll('*')].filter(
          (element) => element.children.length === 0 && /\S/.test(element.textContent ?? ''),
        )

        return {
          animating: document
            .getAnimations()
            .filter(
              (animation) =>
                animation.effect instanceof KeyframeEffect &&
                animation.effect.target instanceof Element &&
                heading.contains(animation.effect.target),
            ).length,
          hidden: leaves.filter((leaf) => {
            const { color, visibility } = getComputedStyle(leaf)

            return visibility !== 'visible' || color === 'rgba(0, 0, 0, 0)'
          }).length,
          letters: leaves.length,
        }
      })

      expect(state.letters).toBe(nonSpaceLength(hero[locale]))
      expect(state.hidden).toBe(0)
      expect(state.animating).toBe(0)
    })
  }
})

test.describe('client hint headers', () => {
  const hints = ['accept-ch', 'critical-ch'] as const

  for (const locale of locales) {
    test(`/${locale} does not ask for the colour-scheme hint`, async ({ request }) => {
      const response = await request.get(`/${locale}`, { maxRedirects: 0 })

      expect(response.status()).toBe(200)
      for (const hint of hints) {
        expect(response.headers()[hint], hint).toBeUndefined()
      }
      expect(response.headers().vary ?? '').not.toMatch(/sec-ch-prefers-color-scheme/i)
    })
  }

  test('/admin keeps asking for it', async ({ request }) => {
    // The login page answers 200 itself: the headers are the admin's own,
    // not those of a redirect.
    const response = await request.get('/admin/login', { maxRedirects: 0 })
    const headers = response.headers()

    expect(response.status()).toBe(200)
    expect(headers['accept-ch']).toMatch(/sec-ch-prefers-color-scheme/i)
    expect(headers['critical-ch']).toMatch(/sec-ch-prefers-color-scheme/i)
    // Not `vary`: Next writes its own on every page, over the configured one.
  })
})

test.describe('headers kept', () => {
  for (const locale of locales) {
    test(`/${locale} still sends the security headers, reports CSP, and hides x-powered-by`, async ({
      request,
    }) => {
      const headers = (await request.get(`/${locale}`, { maxRedirects: 0 })).headers()

      expect(headers['x-content-type-options']).toBe('nosniff')
      expect(headers['referrer-policy']).toBe('strict-origin-when-cross-origin')
      expect(headers['permissions-policy']).toContain('camera=()')
      expect(headers['x-frame-options']).toBe('SAMEORIGIN')
      // The enforced policy leaves scripts out; the full one only reports.
      expect(headers['content-security-policy']).toBe(
        "frame-ancestors 'self'; object-src 'none'; base-uri 'self'; form-action 'self'",
      )
      expect(headers['x-powered-by']).toBeUndefined()

      const reportOnly = headers['content-security-policy-report-only']

      expect(reportOnly).toBeDefined()
      for (const directive of [
        "script-src 'self' 'unsafe-inline'",
        "object-src 'none'",
        "base-uri 'self'",
        "form-action 'self'",
      ]) {
        expect(reportOnly, directive).toContain(directive)
      }
      // Ignored in a Report-Only policy: framing stays with the enforced one.
      expect(reportOnly).not.toContain('frame-ancestors')
    })
  }

  test('/admin hides x-powered-by, has no report-only CSP and denies framing', async ({
    request,
  }) => {
    const headers = (await request.get('/admin/login', { maxRedirects: 0 })).headers()

    expect(headers['x-powered-by']).toBeUndefined()
    expect(headers['content-security-policy-report-only']).toBeUndefined()
    expect(headers['x-frame-options']).toBe('DENY')
    expect(headers['x-content-type-options']).toBe('nosniff')
  })
})

test.describe('no Content-Security-Policy violation', () => {
  type Violation = { blockedURI: string; violatedDirective: string }

  test('the pages report nothing against the policy', async ({ page }) => {
    await page.addInitScript(() => {
      const w = window as unknown as { __violations: unknown[] }

      w.__violations = []
      document.addEventListener('securitypolicyviolation', (event) => {
        w.__violations.push({
          blockedURI: event.blockedURI,
          violatedDirective: event.violatedDirective,
        })
      })
    })

    const paths = [
      '/fr',
      '/fr/projects',
      `/fr/projects/${projects[0].slug}`,
      `/fr/journal/${journalEntries[0].slug}`,
      '/en',
    ]

    for (const path of paths) {
      const response = await page.goto(path)

      expect(response?.status(), path).toBe(200)
      await page.waitForLoadState('load')
      await page.evaluate(() => window.scrollTo(0, document.body.scrollHeight))

      const violations = await page.evaluate(
        () => (window as unknown as { __violations: Violation[] }).__violations,
      )

      expect(
        violations,
        `${path}: ${violations.map((v) => `${v.violatedDirective} blocked ${v.blockedURI}`).join('; ')}`,
      ).toEqual([])
    }
  })
})
