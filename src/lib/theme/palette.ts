/**
 * Central color registry for the admin-driven theme system.
 *
 * Each entry only needs a light-mode and dark-mode accent hex plus which
 * foreground text tone (light or dark) reads best on top of it — every other
 * derived value (hover/strong shade, soft background tint, soft border) is
 * computed generically from `--accent` via `color-mix()` in globals.css, so
 * adding a new color here is enough to make it fully themed everywhere.
 *
 * To add a color: add an entry with a unique `key`, and a migration adding that
 * key to the eight Postgres enums (see extend_palette). It then appears in the
 * Payload admin pickers, with a swatch.
 */

export type ForegroundTone = 'dark' | 'light'

export interface PaletteColor {
  key: string
  /** Only ever rendered in the Payload admin (select options + swatch picker). */
  label: string
  light: string
  dark: string
  fgOnLight: ForegroundTone
  fgOnDark: ForegroundTone
}

// Near-white / near-black text tones used on top of accent-colored surfaces.
export const FOREGROUND_TONES: Record<ForegroundTone, string> = {
  light: '#fff8f0',
  dark: '#180f06',
}

export const palette: PaletteColor[] = [
  { key: 'orange', label: 'Orange', light: '#a1490c', dark: '#ff8a3d', fgOnLight: 'light', fgOnDark: 'dark' },
  { key: 'tangerine', label: 'Mandarine', light: '#ba4c01', dark: '#f6722b', fgOnLight: 'light', fgOnDark: 'dark' },
  { key: 'coral', label: 'Corail', light: '#c2410c', dark: '#ff8566', fgOnLight: 'light', fgOnDark: 'dark' },
  { key: 'vermilion', label: 'Vermillon', light: '#d22b33', dark: '#fb5655', fgOnLight: 'light', fgOnDark: 'dark' },
  { key: 'red', label: 'Rouge', light: '#b91c1c', dark: '#f87171', fgOnLight: 'light', fgOnDark: 'dark' },
  { key: 'crimson', label: 'Cramoisi', light: '#9f1239', dark: '#fb7185', fgOnLight: 'light', fgOnDark: 'dark' },
  { key: 'rose', label: 'Rose', light: '#be123c', dark: '#fb7185', fgOnLight: 'light', fgOnDark: 'dark' },
  { key: 'pink', label: 'Rose vif', light: '#be185d', dark: '#f472b6', fgOnLight: 'light', fgOnDark: 'dark' },
  { key: 'purple', label: 'Pourpre', light: '#7e22ce', dark: '#c084fc', fgOnLight: 'light', fgOnDark: 'dark' },
  { key: 'violet', label: 'Violet', light: '#6d28d9', dark: '#a78bfa', fgOnLight: 'light', fgOnDark: 'dark' },
  { key: 'indigo', label: 'Indigo', light: '#4338ca', dark: '#818cf8', fgOnLight: 'light', fgOnDark: 'dark' },
  { key: 'blue', label: 'Bleu', light: '#1d4ed8', dark: '#60a5fa', fgOnLight: 'light', fgOnDark: 'dark' },
  { key: 'sky', label: 'Ciel', light: '#0369a1', dark: '#38bdf8', fgOnLight: 'light', fgOnDark: 'dark' },
  { key: 'cyan', label: 'Cyan', light: '#0e7490', dark: '#22d3ee', fgOnLight: 'light', fgOnDark: 'dark' },
  { key: 'teal', label: 'Sarcelle', light: '#0f766e', dark: '#2dd4bf', fgOnLight: 'light', fgOnDark: 'dark' },
  { key: 'mint', label: 'Menthe', light: '#0c7e5c', dark: '#6ee7b7', fgOnLight: 'light', fgOnDark: 'dark' },
  { key: 'emerald', label: 'Émeraude', light: '#047857', dark: '#34d399', fgOnLight: 'light', fgOnDark: 'dark' },
  { key: 'green', label: 'Vert', light: '#15803d', dark: '#4ade80', fgOnLight: 'light', fgOnDark: 'dark' },
  { key: 'lime', label: 'Citron vert', light: '#4d7c0f', dark: '#a3e635', fgOnLight: 'light', fgOnDark: 'dark' },
  { key: 'olive', label: 'Olive', light: '#5f6b1f', dark: '#c3d16a', fgOnLight: 'light', fgOnDark: 'dark' },
  { key: 'gold', label: 'Or', light: '#92660a', dark: '#e8b93f', fgOnLight: 'light', fgOnDark: 'dark' },
  { key: 'amber', label: 'Ambre', light: '#b45309', dark: '#fbbf24', fgOnLight: 'light', fgOnDark: 'dark' },
  { key: 'yellow', label: 'Jaune', light: '#9e6007', dark: '#facc15', fgOnLight: 'light', fgOnDark: 'dark' },
  { key: 'mustard', label: 'Moutarde', light: '#816d00', dark: '#f9d94a', fgOnLight: 'light', fgOnDark: 'dark' },
  { key: 'cocoa', label: 'Cacao', light: '#8b5e3c', dark: '#d6a878', fgOnLight: 'light', fgOnDark: 'dark' },
  { key: 'slate', label: 'Ardoise', light: '#475569', dark: '#a3b1c6', fgOnLight: 'light', fgOnDark: 'dark' },
  { key: 'gray', label: 'Gris', light: '#4b5563', dark: '#a8afb8', fgOnLight: 'light', fgOnDark: 'dark' },
  { key: 'neutral', label: 'Neutre', light: '#525252', dark: '#a8a8a8', fgOnLight: 'light', fgOnDark: 'dark' },
]

/** The palette as the options of a Payload select, for every field that picks a color. */
export const colorOptions = palette.map((color) => ({ label: color.label, value: color.key }))

export const paletteByKey: Record<string, PaletteColor> = Object.fromEntries(
  palette.map((color) => [color.key, color]),
)

export const DEFAULT_PALETTE_KEY = 'orange'

export function getPaletteColor(key: string | null | undefined): PaletteColor {
  if (key && paletteByKey[key]) {
    return paletteByKey[key]
  }

  return paletteByKey[DEFAULT_PALETTE_KEY]
}

/**
 * Builds the inline <style> content that overrides --accent/--accent-fg/
 * --accent-2 for the current request, based on the primary/accent colors
 * chosen in Payload: the site's (locale layout), or a page's own (PageAccent).
 * Every other accent-* token is derived from these via
 * color-mix() in globals.css, so this is the only per-color CSS needed.
 */
export function buildThemeStyle(primaryKey: string | null | undefined, accentKey: string | null | undefined) {
  const primary = getPaletteColor(primaryKey)
  const accent = accentKey ? getPaletteColor(accentKey) : null

  return `:root {
  --accent: ${primary.light};
  --accent-fg: ${FOREGROUND_TONES[primary.fgOnLight]};
  --accent-2: ${accent ? accent.light : 'var(--accent)'};
}
:root.dark {
  --accent: ${primary.dark};
  --accent-fg: ${FOREGROUND_TONES[primary.fgOnDark]};
  --accent-2: ${accent ? accent.dark : 'var(--accent)'};
}`
}
