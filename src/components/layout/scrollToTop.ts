import type { MouseEvent } from 'react'

/**
 * For a link to the page already on screen: scrolls back up to its top, the
 * way tapping an iPhone's status bar does, instead of loading it again.
 * Clicks that open the link elsewhere (a new tab) are left alone.
 */
export function scrollToTop(event: MouseEvent<HTMLAnchorElement>, href: string) {
  const modified = event.metaKey || event.ctrlKey || event.shiftKey || event.altKey

  if (modified || event.button !== 0) {
    return
  }

  event.preventDefault()
  const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches

  window.scrollTo({ behavior: reduceMotion ? 'auto' : 'smooth', top: 0 })
  // Drop a hash (#projects…) so the address matches the place.
  if (window.location.hash) {
    window.history.replaceState(window.history.state, '', href)
  }
}
