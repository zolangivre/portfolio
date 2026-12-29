'use client'

import { useEffect, useState, useSyncExternalStore } from 'react'

const subscribeToNothing = () => () => {}

/**
 * Reveals `text` one character at a time, like it's being typed live.
 * Starts after `delay` (roughly when a fade-in entrance finishes, so typing
 * doesn't run underneath still-translucent text) and skips straight to the
 * full text for prefers-reduced-motion. Used by the titles of the project and
 * journal pages (AnimatedTitle); the homepage name has the same effect in CSS
 * (`.hero-title-letter`), as it can't wait for hydration.
 *
 * The server render — and the hydration pass that has to match it — gets
 * the full text, so the h1 in the HTML carries the real title for crawlers
 * instead of an empty span. The browser switches to the typed length right
 * after hydration, while the title is still inside its opacity-0 entrance,
 * so the full text is never seen.
 */
export function useTypewriter(text: string, speed = 55, delay = 550) {
  const [length, setLength] = useState(0)
  const hydrated = useSyncExternalStore(
    subscribeToNothing,
    () => true,
    () => false,
  )

  useEffect(() => {
    let index = 0
    let interval: number | undefined
    const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches

    // Both branches set state from inside this callback, not synchronously in
    // the effect body — it only ever fires later (immediately for reduced
    // motion, after `delay` otherwise), which is what lets it reset the
    // count when `text` changes without causing a render-time state update.
    const timeout = window.setTimeout(
      () => {
        if (prefersReducedMotion || text.length === 0) {
          setLength(text.length)
          return
        }

        setLength(0)
        interval = window.setInterval(() => {
          index += 1
          setLength(index)

          if (index >= text.length && interval !== undefined) {
            window.clearInterval(interval)
          }
        }, speed)
      },
      prefersReducedMotion ? 0 : delay,
    )

    return () => {
      window.clearTimeout(timeout)
      if (interval !== undefined) {
        window.clearInterval(interval)
      }
    }
  }, [text, speed, delay])

  return hydrated ? length : text.length
}
