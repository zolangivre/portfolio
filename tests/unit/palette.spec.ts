import { readFileSync } from 'node:fs'

import { describe, expect, it } from 'vitest'

import { isValidHexColor } from '@/lib/color'
import {
  buildThemeStyle,
  colorOptions,
  DEFAULT_PALETTE_KEY,
  FOREGROUND_TONES,
  getPaletteColor,
  palette,
} from '@/lib/theme/palette'

/**
 * The accent is picked in the CMS, so any palette entry can end up on the
 * live site. These checks hold every entry to WCAG AA (4.5:1) for the two
 * pairs it always produces: button text on the accent, and accent text on the
 * page background.
 */

// Read from globals.css so the check follows the real page background.
const css = readFileSync('src/app/globals.css', 'utf8')
const [lightBlock, darkBlock] = css.split(':root.dark')
const pageBackground = {
  dark: darkBlock!.match(/--bg:\s*(#[0-9a-f]{6})/i)![1]!,
  light: lightBlock!.match(/--bg:\s*(#[0-9a-f]{6})/i)![1]!,
}

const luminance = (hex: string) => {
  const [r, g, b] = [1, 3, 5]
    .map((i) => parseInt(hex.slice(i, i + 2), 16) / 255)
    .map((c) => (c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4))

  return 0.2126 * r! + 0.7152 * g! + 0.0722 * b!
}

const contrast = (a: string, b: string) => {
  const [lighter, darker] = [luminance(a), luminance(b)].sort((x, y) => y - x)

  return (lighter! + 0.05) / (darker! + 0.05)
}

const AA = 4.5

const BACKGROUND_TOKENS = ['--bg', '--surface', '--bg-elevated'] as const

const tokenHex = (block: string, token: string) =>
  block.match(new RegExp(`^\\s*${token}:\\s*(#[0-9a-f]{6})`, 'im'))?.[1]

const channels = (hex: string) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16))

const toHex = (rgb: number[]) =>
  `#${rgb.map((c) => Math.round(c).toString(16).padStart(2, '0')).join('')}`

/** color-mix(in srgb, <hex> pct%, <black|white>) */
const mixWith = (hex: string, pct: number, other: 'black' | 'white') =>
  toHex(
    channels(hex).map((c) => (c * pct) / 100 + ((other === 'white' ? 255 : 0) * (100 - pct)) / 100),
  )

/** <hex> at pct% opacity over an opaque background. */
const over = (hex: string, pct: number, background: string) => {
  const bg = channels(background)

  return toHex(channels(hex).map((c, i) => (c * pct) / 100 + (bg[i]! * (100 - pct)) / 100))
}

const modes = [
  { block: lightBlock!, mode: 'light' },
  { block: darkBlock!, mode: 'dark' },
] as const

/**
 * The text color of accent-tinted surfaces (pills, the secondary button on
 * hover), read from the real --accent-ink declaration of each mode.
 */
const accentInk = (block: string, accent: string) => {
  const declared = block.match(/^\s*--accent-ink:\s*var\((--[a-z-]+)\)/m)?.[1]

  expect(declared, '--accent-ink must be declared').toBeDefined()

  if (declared === '--accent') return accent

  const strong = block.match(
    /^\s*--accent-strong:\s*color-mix\(in srgb,\s*var\(--accent\)\s+(\d+)%,\s*(black|white)\)/m,
  )

  expect(declared).toBe('--accent-strong')
  expect(strong, '--accent-strong must be a color-mix of the accent').not.toBeNull()

  return mixWith(accent, Number(strong![1]), strong![2] as 'black' | 'white')
}

const softPercent = (block: string) => {
  const match = block.match(
    /^\s*--accent-soft:\s*color-mix\(in srgb,\s*var\(--accent\)\s+(\d+)%,\s*transparent\)/m,
  )

  expect(match, '--accent-soft must be a color-mix of the accent').not.toBeNull()

  return Number(match![1])
}

describe('palette', () => {
  it('has unique keys and valid hex values', () => {
    expect(new Set(palette.map((color) => color.key)).size).toBe(palette.length)

    for (const color of palette) {
      expect(isValidHexColor(color.light), color.key).toBe(true)
      expect(isValidHexColor(color.dark), color.key).toBe(true)
    }
  })

  // Shared by the settings and the colour of a page: the same tested palette.
  it('offers the 24 colours as select options, in palette order', () => {
    expect(colorOptions).toHaveLength(24)
    expect(colorOptions).toEqual(palette.map(({ key, label }) => ({ label, value: key })))
  })

  it.each(palette.map((color) => [color.key, color] as const))(
    '%s: button text on the accent meets AA in both modes',
    (_key, color) => {
      expect(contrast(color.light, FOREGROUND_TONES[color.fgOnLight])).toBeGreaterThanOrEqual(AA)
      expect(contrast(color.dark, FOREGROUND_TONES[color.fgOnDark])).toBeGreaterThanOrEqual(AA)
    },
  )

  it.each(palette.map((color) => [color.key, color] as const))(
    '%s: accent text on the page background meets AA in both modes',
    (_key, color) => {
      expect(contrast(color.light, pageBackground.light)).toBeGreaterThanOrEqual(AA)
      expect(contrast(color.dark, pageBackground.dark)).toBeGreaterThanOrEqual(AA)
    },
  )

  it('declares --accent-ink in the light and the dark theme', () => {
    expect(lightBlock).toMatch(/^\s*--accent-ink:\s*var\(--accent-strong\)/m)
    expect(darkBlock).toMatch(/^\s*--accent-ink:\s*var\(--accent\)/m)
    expect(css).toMatch(/--color-accent-ink:\s*var\(--accent-ink\)/)
  })

  describe.each(modes)('accent ink in $mode mode', ({ block, mode }) => {
    it.each(palette.map((color) => [color.key, color] as const))(
      '%s: ink on accent-soft over every background meets AA',
      (_key, color) => {
        const accent = color[mode]
        const ink = accentInk(block, accent)

        for (const token of BACKGROUND_TOKENS) {
          const background = tokenHex(block, token)

          expect(background, token).toBeDefined()

          const tinted = over(accent, softPercent(block), background!)

          expect(contrast(ink, tinted), `${token} + accent-soft`).toBeGreaterThanOrEqual(AA)
        }
      },
    )

    it.each(palette.map((color) => [color.key, color] as const))(
      '%s: ink on --surface alone (secondary button hover) meets AA',
      (_key, color) => {
        const ink = accentInk(block, color[mode])

        expect(contrast(ink, tokenHex(block, '--surface')!)).toBeGreaterThanOrEqual(AA)
      },
    )
  })

  it('falls back to the default color for an unknown or empty key', () => {
    expect(getPaletteColor('not-a-color').key).toBe(DEFAULT_PALETTE_KEY)
    expect(getPaletteColor(null).key).toBe(DEFAULT_PALETTE_KEY)
    expect(getPaletteColor('sky').key).toBe('sky')
  })

  it('builds the theme style for both modes', () => {
    const sky = getPaletteColor('sky')
    const lime = getPaletteColor('lime')
    const style = buildThemeStyle('sky', 'lime')

    expect(style).toContain(`--accent: ${sky.light};`)
    expect(style).toContain(`--accent: ${sky.dark};`)
    expect(style).toContain(`--accent-2: ${lime.light};`)
    expect(style).toContain(`--accent-2: ${lime.dark};`)
  })

  it('reuses the primary color when no secondary accent is chosen', () => {
    expect(buildThemeStyle('sky', null)).toContain('--accent-2: var(--accent);')
  })
})
