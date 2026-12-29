'use client'

import { useEffect } from 'react'

const INTERACTIVE = 'a[href], button, input, textarea, select, summary, label, video'

type TransitioningDocument = Document & {
  activeViewTransition?: { skipTransition: () => void } | null
}

/** The first of `selector` drawn under a point, found by its box alone. */
function boxAt(selector: string, x: number, y: number): HTMLElement | undefined {
  return [...document.querySelectorAll<HTMLElement>(selector)].find((element) => {
    const { bottom, left, right, top } = element.getBoundingClientRect()

    return x >= left && x <= right && y >= top && y <= bottom
  })
}

/**
 * The control under a point that turns the running transition around, and so
 * needs it still running: the close button of MediaGallery's lightbox (it
 * covers the page while it's open), a tile while the last photo flies home
 * (the header covers those), or ThemeToggle's.
 */
function turningControlAt(x: number, y: number): HTMLElement | undefined {
  if (document.querySelector('.yarl__portal_open')) {
    return boxAt('.yarl__portal_open .yarl__toolbar button', x, y)
  }

  if (
    document.documentElement.dataset.galleryTransition === 'close' &&
    !boxAt('.site-header', x, y)
  ) {
    return boxAt('.media-gallery-item', x, y)
  }

  return boxAt('.theme-toggle-item', x, y)
}

/**
 * Lets the page answer while a view transition plays. The browser shows
 * pictures of what it captured (the page during the theme reveal, the header
 * during a page change) and takes the real elements out of reach until the
 * end: a link clicked in that half-second did nothing at all.
 *
 * A click that landed on nothing is given back to what the visitor saw under
 * the pointer. A control that turns the transition around gets it as is;
 * for anything else the transition ends first, which puts the page back
 * within reach. Clicks that did reach something are left alone.
 *
 * Browsers without `document.activeViewTransition` keep the short wait.
 */
export function TransitionClicks() {
  useEffect(() => {
    function handleClick(event: MouseEvent) {
      const transition = (document as TransitioningDocument).activeViewTransition

      // `detail` is 0 for a click made from the keyboard: it has no position.
      if (!transition || event.detail === 0 || !(event.target instanceof Element)) {
        return
      }

      const { clientX, clientY } = event

      // It reached something, or there was nothing there to reach.
      if (event.target.closest(INTERACTIVE) || !boxAt(INTERACTIVE, clientX, clientY)) {
        return
      }

      let missed = turningControlAt(clientX, clientY)

      if (!missed) {
        transition.skipTransition()
        missed =
          document.elementFromPoint(clientX, clientY)?.closest<HTMLElement>(INTERACTIVE) ??
          undefined
      }

      if (missed) {
        event.stopPropagation()
        missed.focus({ preventScroll: true })
        // A copy of the click, so that a Cmd+click still opens a new tab.
        missed.dispatchEvent(new MouseEvent('click', event))
      }
    }

    document.addEventListener('click', handleClick, true)

    return () => document.removeEventListener('click', handleClick, true)
  }, [])

  return null
}
