import { expect, type Page, test } from '@playwright/test'

/** The 404 has the shapes to play with whatever background the site uses. */
const lostPage = '/fr/projects/cette-page-n-existe-pas'

const centres = (page: Page) =>
  page.locator('.playground-shape').evaluateAll((shapes) =>
    shapes.map((shape) => {
      const { m41, m42 } = new DOMMatrix(getComputedStyle(shape).transform)
      const { offsetHeight, offsetWidth } = shape as HTMLElement

      return { x: m41 + offsetWidth / 2, y: m42 + offsetHeight / 2 }
    }),
  )

/** The shapes once none of them moves any more. */
const settled = async (page: Page) => {
  let last = ''

  await expect
    .poll(
      async () => {
        const before = last

        last = JSON.stringify(await centres(page))

        return last === before
      },
      { intervals: [300], timeout: 15_000 },
    )
    .toBe(true)

  return centres(page)
}

test('the shapes glide in to the spots they were given', async ({ page }) => {
  // Reduced motion draws each one on its spot from the start.
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await page.goto(lostPage)

  const spots = await settled(page)

  await page.emulateMedia({ reducedMotion: 'no-preference' })
  await page.goto(lostPage)

  const landed = await settled(page)

  expect(landed).toHaveLength(6)

  for (const [index, { x }] of landed.entries()) {
    expect(Math.abs(x - spots[index]!.x), `shape ${index}`).toBeLessThan(25)
  }
})

test('a shape let go past the edge of the screen eases back', async ({ page }) => {
  await page.goto(lostPage)

  const { x, y } = (await settled(page))[0]!

  // Held by its right side, so the pointer stays on screen as it goes past.
  await page.mouse.move(x + 60, y)
  await page.mouse.down()
  await page.mouse.move(5, y, { steps: 10 })
  // Held still: let go with no speed of its own.
  await page.waitForTimeout(200)

  const held = (await centres(page))[0]!.x
  const path = page.evaluate(
    () =>
      new Promise<number[]>((resolve) => {
        const shape = document.querySelector<HTMLElement>('.playground-shape')!
        const seen: number[] = []
        const look = () => {
          seen.push(new DOMMatrix(getComputedStyle(shape).transform).m41 + shape.offsetWidth / 2)

          if (seen.length < 90) {
            requestAnimationFrame(look)
          } else {
            resolve(seen)
          }
        }

        look()
      }),
  )

  await page.mouse.up()

  const seen = await path
  const edge = await page
    .locator('.playground-shape')
    .first()
    .evaluate((shape) => (shape as HTMLElement).offsetWidth / 2)
  const steps = seen.slice(1).map((position, index) => position - seen[index]!)

  expect(held).toBeLessThan(edge - 30)
  expect(Math.max(...steps)).toBeLessThan((edge - held) / 2)
  expect(Math.abs((await settled(page))[0]!.x - edge)).toBeLessThan(2)
})
