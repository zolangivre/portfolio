'use client'

import { motion } from 'motion/react'
import { usePathname } from 'next/navigation'
import { useEffect } from 'react'

import type { Dictionary } from '@/lib/i18n/dictionary'
import { locales, type Locale } from '@/lib/locale'
import { DURATION_UI, EASE_OUT_PREMIUM } from '@/lib/motion/tokens'

type LanguageSwitcherProps = {
  dictionary: Dictionary
  locale: Locale
}

const localeLabels: Record<Locale, string> = {
  fr: 'FR',
  en: 'EN',
}

// Each language named in itself, as a visitor looking for it would read it.
// The label starts with the visible code ("EN, English") so voice control
// ("click EN") still matches (WCAG 2.5.3, axe's label-content-name-mismatch).
const localeNames: Record<Locale, string> = {
  fr: 'Français',
  en: 'English',
}

const EXIT_TIMING = 'var(--duration-ui) var(--ease-out-premium)'

/** Past this, a page still waiting for the next one is shown again. */
const STILL_HERE_MS = 2500

let stillHere = 0

/** Whether the load the last click asked for has started (see handleNavigateError). */
let loading = false

function handleLanguageChange(event: React.MouseEvent<HTMLAnchorElement>) {
  const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches
  const opensElsewhere =
    event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey

  // The navigation itself is the plain <a href> (see below) — this only
  // dresses it. The browser keeps painting this document until the next one
  // commits, so the fade plays while the new page loads instead of delaying
  // the request.
  if (prefersReducedMotion || opensElsewhere) {
    return
  }

  const root = document.getElementById('main-content')

  // Until the browser starts this load, what it gives up is an earlier one.
  loading = false

  // Opacity and transform only — a blur here would re-rasterize the whole
  // page on every frame of the exit.
  if (root) {
    root.style.transition = `opacity ${EXIT_TIMING}, transform ${EXIT_TIMING}`
    root.style.opacity = '0'
    root.style.transform = 'scale(0.99)'
    // The new page is late, or the visitor stopped it, which Safari doesn't
    // report (see handleNavigateError): better this one than a blank screen.
    window.clearTimeout(stillHere)
    stillHere = window.setTimeout(() => undoLanguageChange({ fade: true }), STILL_HERE_MS)
  }
}

/** Brings the page back from its exit; with `fade`, from wherever the fade had got. */
function undoLanguageChange({ fade }: { fade: boolean }) {
  const root = document.getElementById('main-content')

  window.clearTimeout(stillHere)

  if (root) {
    if (!fade) {
      root.style.transition = ''
    }

    root.style.opacity = ''
    root.style.transform = ''
  }
}

export function LanguageSwitcher({ dictionary, locale }: LanguageSwitcherProps) {
  useEffect(() => {
    // Back/forward can restore this page from the bfcache exactly as it was
    // left — mid-fade at opacity 0. Undo the exit dressing when that happens.
    function handlePageShow(event: PageTransitionEvent) {
      if (event.persisted) {
        undoLanguageChange({ fade: false })
      }
    }

    function handleNavigate(event: Event) {
      const { destination } = event as Event & { destination: { sameDocument: boolean } }

      if (!destination.sameDocument) {
        loading = true
      }
    }

    // The visitor stopped the load (Escape, the browser's stop button): no
    // new page is coming, and this one would stay invisible. A click also ends
    // whatever navigation was under way, the router writing the address or a
    // first click on the same link: that error comes before our load starts.
    function handleNavigateError() {
      if (loading) {
        undoLanguageChange({ fade: true })
      }
    }

    // The Navigation API: not in TypeScript's DOM types yet, nor in older browsers.
    const { navigation } = window as Window & { navigation?: EventTarget }

    window.addEventListener('pageshow', handlePageShow)
    navigation?.addEventListener('navigate', handleNavigate)
    navigation?.addEventListener('navigateerror', handleNavigateError)

    return () => {
      window.removeEventListener('pageshow', handlePageShow)
      navigation?.removeEventListener('navigate', handleNavigate)
      navigation?.removeEventListener('navigateerror', handleNavigateError)
    }
  }, [])

  const pathname = usePathname()
  const localePrefix = `/${locale}`
  const suffix = pathname.startsWith(localePrefix) ? pathname.slice(localePrefix.length) : ''

  return (
    <div
      aria-label={dictionary.nav.languageSwitcherLabel}
      className="language-switcher"
      role="group"
    >
      {locales.map((entry) => {
        const href = `/${entry}${suffix}`

        return (
          // A plain <a> forces a full page load instead of a Next.js
          // client-side transition: the [locale] segment renders <html>, so
          // a client-side swap between locales remounts next-themes' inline
          // script and React rejects it ("Encountered a script tag while
          // rendering React component"). A hard navigation re-runs SSR/
          // hydration cleanly — handleLanguageChange only dresses that
          // reload with an exit animation, it doesn't replace it.
          <a
            aria-current={entry === locale ? 'true' : undefined}
            aria-label={`${localeLabels[entry]}, ${localeNames[entry]}`}
            className="language-switcher-item"
            data-active={entry === locale}
            href={href}
            hrefLang={entry}
            key={entry}
            lang={entry}
            onClick={handleLanguageChange}
          >
            {entry === locale ? (
              <motion.span
                className="theme-toggle-active"
                layoutId="language-switcher-active"
                transition={{ duration: DURATION_UI, ease: EASE_OUT_PREMIUM }}
              />
            ) : null}
            <motion.span
              className="relative z-10"
              transition={{ type: 'spring', stiffness: 400, damping: 20 }}
              whileHover={{ scale: 1.1 }}
            >
              {localeLabels[entry]}
            </motion.span>
          </a>
        )
      })}
    </div>
  )
}
