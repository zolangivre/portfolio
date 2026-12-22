import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { describe, expect, it } from 'vitest'

import * as tokens from '@/lib/motion/tokens'

/**
 * `motion` props can't read CSS custom properties, so tokens.ts repeats the
 * values of globals.css. Nothing but this file keeps the two in step.
 */

const css = readFileSync(resolve(process.cwd(), 'src/app/globals.css'), 'utf8')

const cssValue = (property: string) => {
  const value = css.match(new RegExp(`^\\s*${property}:\\s*([^;]+);`, 'm'))?.[1]?.trim()
  expect(value, `${property} in globals.css`).toBeDefined()

  return value!
}

const exported = tokens as unknown as Record<string, unknown>

const durations = [
  ['DURATION_FAST', '--duration-fast'],
  ['DURATION_UI', '--duration-ui'],
  ['DURATION_BASE', '--duration-base'],
  ['DURATION_SLOW', '--duration-slow'],
  ['DURATION_REVEAL', '--duration-reveal'],
] as const

const easings = [
  ['EASE_OUT_PREMIUM', '--ease-out-premium'],
  ['EASE_BOUNCE', '--ease-bounce'],
  ['EASE_IN_OUT_PREMIUM', '--ease-in-out-premium'],
] as const

describe('motion tokens', () => {
  it.each(durations)('%s (seconds) equals %s (ms)', (name, property) => {
    const [, milliseconds] = cssValue(property).match(/^(\d+)ms$/) ?? []

    expect(exported[name]).toBe(Number(milliseconds) / 1000)
  })

  it.each(easings)('%s equals %s', (name, property) => {
    const [, points] = cssValue(property).match(/^cubic-bezier\(([^)]+)\)$/) ?? []

    expect(exported[name]).toStrictEqual(points?.split(',').map(Number))
  })

  it('has a 0.6s reveal duration', () => {
    expect(exported.DURATION_REVEAL).toBe(0.6)
  })

  it('has the pop spring of the contact form', () => {
    expect(exported.springPop).toStrictEqual({ bounce: 0.25, duration: 0.5, type: 'spring' })
  })
})

describe('cssEasing', () => {
  it('writes an easing as a CSS cubic-bezier()', () => {
    expect(tokens.cssEasing(tokens.EASE_OUT_PREMIUM)).toBe('cubic-bezier(0.22, 1, 0.36, 1)')
  })

  it.each(easings)('gives for %s the value of %s', (name, property) => {
    expect(tokens.cssEasing(tokens[name])).toBe(cssValue(property))
  })
})
