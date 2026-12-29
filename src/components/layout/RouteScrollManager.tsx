'use client'

import { usePathname } from 'next/navigation'
import { useEffect, useLayoutEffect, useRef } from 'react'

import { arrive, noteHistoryMove, savePosition, startAt } from '@/lib/navigationMemory'
import { consumePendingScrollHash } from '@/lib/pendingScrollHash'

// The destination's sections may not be in the DOM yet when this runs (a
// slow render, the page still arriving): same reasoning as NavScrollSpy's retry.
const MAX_ATTEMPTS = 20
const RETRY_DELAY = 150

/** Whether the middle of an element is on screen, shelves scrolled sideways included. */
function isCentreOnScreen(element: Element) {
  const { height, left, top, width } = element.getBoundingClientRect()
  const x = left + width / 2
  const y = top + height / 2

  return x >= 0 && x <= window.innerWidth && y >= 0 && y <= window.innerHeight
}

/**
 * next/link only scrolls to top when the destination page's first element
 * isn't already inside the current viewport — otherwise it preserves
 * scroll position, like browser back/forward (see next/link docs, "scroll"
 * prop). That reads as "the new page opened scrolled down" when navigating
 * from deep in a long page (e.g. a project card near the bottom of the
 * home page) to a shorter one, so on a real route change we scroll to top
 * ourselves by default.
 *
 * The exception is a cross-page hash link (e.g. from /journal, clicking a
 * nav item back to /#projects): HashScrollHandler records that intent at
 * click time, before navigation starts, and this consumes it here — reading
 * `window.location.hash` directly on mount instead would race against
 * exactly when Next's router applies the hash portion of the URL, which
 * isn't guaranteed to happen before this effect runs.
 *
 * A layout effect, so the scroll lands before the new page is painted — and
 * before a view transition snapshots it: a card's device morphing back from
 * its project page has to fly to where the card actually ends up. It's
 * applied once more on the next frame, because next/link runs its own
 * scroll-into-view after this and can nudge the page off by a few dozen
 * pixels. In between, the browser's scroll anchoring is off: a section that
 * takes its height once mounted (TimelineDetails) would scroll the page along,
 * away from a position that already counts that height.
 *
 * Browser back/forward and the pages' own back links (BackLink) return to
 * where the visitor was on that page (navigationMemory) rather than to the
 * top. A back link also makes sure the card it left from is on screen: the
 * visitor may have gone on to the next project, and a shelf on a phone starts
 * again from its first card.
 */
export function RouteScrollManager() {
  const pathname = usePathname()
  const isFirstRender = useRef(true)

  useEffect(() => {
    const onPopState = () => noteHistoryMove(window.location.pathname)
    // Not on the next frame: a link followed first would lose the position.
    // The browser already sends one scroll event per frame.
    const onScroll = () => savePosition(window.scrollY)

    window.addEventListener('popstate', onPopState)
    window.addEventListener('scroll', onScroll, { passive: true })

    return () => {
      window.removeEventListener('popstate', onPopState)
      window.removeEventListener('scroll', onScroll)
    }
  }, [])

  useLayoutEffect(() => {
    if (isFirstRender.current) {
      isFirstRender.current = false
      startAt(pathname)

      return
    }

    const hash = consumePendingScrollHash()
    const { cardId, kind, position } = arrive(pathname)

    // Whether the page is where it should be; false while a hash target
    // hasn't rendered yet.
    function place() {
      if (position !== undefined) {
        window.scrollTo({ top: position, left: 0, behavior: 'instant' })
      }

      if (kind === 'history') {
        return true
      }

      if (kind === 'return' && position !== undefined) {
        const card = cardId ? document.getElementById(cardId) : null

        if (card && !isCentreOnScreen(card)) {
          card.scrollIntoView({ behavior: 'instant', block: 'center', inline: 'center' })
        }

        return true
      }

      if (!hash) {
        window.scrollTo({ top: 0, left: 0, behavior: 'instant' })

        return true
      }

      const target = document.getElementById(hash.slice(1))

      target?.scrollIntoView({ behavior: 'instant', block: 'start' })

      return Boolean(target)
    }

    let attempt = 0
    let timeout = 0

    function retry() {
      if (place() || attempt >= MAX_ATTEMPTS) {
        return
      }

      attempt += 1
      timeout = window.setTimeout(retry, RETRY_DELAY)
    }

    const { style } = document.documentElement

    style.overflowAnchor = 'none'
    place()
    const frame = requestAnimationFrame(() => {
      retry()
      style.overflowAnchor = ''
    })

    return () => {
      cancelAnimationFrame(frame)
      style.overflowAnchor = ''
      window.clearTimeout(timeout)
    }
  }, [pathname])

  return null
}
