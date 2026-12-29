'use client'

import { useTheme } from 'next-themes'
import { motion } from 'motion/react'
import { useSyncExternalStore } from 'react'
import { flushSync } from 'react-dom'

import type { Dictionary } from '@/lib/i18n/dictionary'
import { springPlayful } from '@/lib/motion/tokens'

type ThemeToggleProps = {
  dictionary: Dictionary
}

const themes = ['light', 'dark'] as const

const noopSubscribe = () => () => {}

function useMounted() {
  return useSyncExternalStore(
    noopSubscribe,
    () => true,
    () => false,
  )
}

function SunIcon() {
  return (
    <svg aria-hidden="true" fill="none" height="15" viewBox="0 0 16 16" width="15">
      <path
        d="M8 1.5v1.6M8 12.9v1.6M2.6 8H1M15 8h-1.6M4 4l1.1 1.1M11.9 11.9L13 13M13 4l-1.1 1.1M5.1 11.9L4 13M11.2 8a3.2 3.2 0 1 1-6.4 0 3.2 3.2 0 0 1 6.4 0Z"
        stroke="currentColor"
        strokeLinecap="round"
        strokeWidth="1.3"
      />
    </svg>
  )
}

function MoonIcon() {
  return (
    <svg aria-hidden="true" fill="none" height="15" viewBox="0 0 16 16" width="15">
      <path
        d="M13.9 9.3A5.8 5.8 0 1 1 6.7 2.1a4.6 4.6 0 0 0 7.2 7.2Z"
        stroke="currentColor"
        strokeLinecap="round"
        strokeLinejoin="round"
        strokeWidth="1.3"
      />
    </svg>
  )
}

type Theme = (typeof themes)[number]

type Reveal = {
  /** The circle's own animation, once the browser has started it. */
  circle?: Animation
  /** The theme inside the circle. */
  inside: Theme
  /** The theme it's heading to: `inside`, or the other once turned around. */
  option: Theme
  transition: { finished: Promise<void>; ready: Promise<void>; skipTransition: () => void }
}

/** The reveal on screen, if any. */
let reveal: Reveal | null = null

/** What next-themes sets on <html> for a theme, set without going through it. */
function paint(theme: Theme) {
  const root = document.documentElement

  root.dataset.themeHeld = ''
  root.classList.remove(...themes)
  root.classList.add(theme)
  root.style.colorScheme = theme
  void root.offsetWidth
  delete root.dataset.themeHeld
}

/**
 * Sends the running circle back the way it came, from the size it has. Not a
 * second view transition: the browser ends the first to start one, and shows
 * the finished page for a frame in between — a flash of the theme being left.
 *
 * The choice itself is made at once (stored, buttons updated). Only the
 * colours inside the circle wait: they're a live picture of the page, so they
 * stay on `inside` until the circle has closed over them.
 */
function turnAround(running: Reveal, option: Theme, setTheme: (theme: string) => void) {
  running.option = option
  flushSync(() => setTheme(option))
  paint(running.inside)
  running.circle?.reverse()
}

/**
 * Turns a theme switch into the site's signature "moment": an expanding
 * circle sweeps out from the clicked button revealing the new theme,
 * powered by the native View Transitions API. --theme-x/--theme-y feed the
 * clip-path keyframe defined in globals.css. flushSync is required so
 * next-themes' `.dark` class mutation happens synchronously inside the
 * transition callback — otherwise the "before" snapshot captured by the
 * browser would already show the new theme.
 */
function setThemeWithTransition(
  event: { currentTarget: HTMLElement },
  option: Theme,
  active: Theme | undefined,
  setTheme: (theme: string) => void,
) {
  // Already there, or on the way: nothing to reveal.
  if ((reveal?.option ?? active) === option) {
    setTheme(option)
    return
  }

  if (reveal?.circle) {
    turnAround(reveal, option, setTheme)
    return
  }

  const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches
  const supportsViewTransition =
    typeof document !== 'undefined' && 'startViewTransition' in document

  if (prefersReducedMotion || !supportsViewTransition) {
    setTheme(option)
    return
  }

  const root = document.documentElement
  const rect = event.currentTarget.getBoundingClientRect()
  root.style.setProperty('--theme-x', `${rect.left + rect.width / 2}px`)
  root.style.setProperty('--theme-y', `${rect.top + rect.height / 2}px`)
  // Route changes run view transitions too; this flag keeps the circular
  // reveal in globals.css to theme switches only.
  root.dataset.themeTransition = ''

  const transition = (
    document as Document & {
      startViewTransition: (callback: () => void) => Reveal['transition']
    }
  ).startViewTransition(() => {
    flushSync(() => setTheme(option))
  })
  const current: Reveal = { inside: option, option, transition }

  reveal = current

  // Rejects when the transition is skipped before it starts: no circle then.
  transition.ready.then(
    () => {
      current.circle = document
        .getAnimations()
        .find(
          ({ effect }) =>
            effect instanceof KeyframeEffect &&
            effect.pseudoElement === '::view-transition-new(root)',
        )
      // Closed again: over now, not when the untouched layers run out.
      current.circle?.addEventListener('finish', () => {
        if (current.option !== current.inside) {
          transition.skipTransition()
        }
      })
    },
    () => {},
  )

  void transition.finished.finally(() => {
    // A click before the circle was there starts over (above): the end of
    // this one must not clear what the new one still needs.
    if (reveal === current) {
      reveal = null
      delete root.dataset.themeTransition

      if (current.option !== current.inside) {
        paint(current.option)
      }
    }
  })
}

export function ThemeToggle({ dictionary }: ThemeToggleProps) {
  const { theme, resolvedTheme, setTheme } = useTheme()
  const mounted = useMounted()

  const active = mounted
    ? ((theme === 'system' ? resolvedTheme : theme) as Theme | undefined)
    : undefined

  return (
    <div aria-label={dictionary.nav.themeToggleLabel} className="theme-toggle" role="group">
      {themes.map((option) => (
        <button
          aria-pressed={active === option}
          aria-label={option === 'light' ? dictionary.nav.lightLabel : dictionary.nav.darkLabel}
          className="theme-toggle-item"
          data-active={active === option}
          key={option}
          onClick={(event) => setThemeWithTransition(event, option, active, setTheme)}
          type="button"
        >
          {active === option ? (
            <motion.span
              className="theme-toggle-active"
              layoutId="theme-toggle-active"
              transition={springPlayful}
            />
          ) : null}
          <motion.span
            className="theme-toggle-icon"
            transition={{ type: 'spring', stiffness: 400, damping: 20 }}
            whileHover={{ rotate: 14, scale: 1.12 }}
          >
            {option === 'light' ? <SunIcon /> : <MoonIcon />}
          </motion.span>
        </button>
      ))}
    </div>
  )
}
