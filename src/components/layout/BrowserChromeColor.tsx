'use client'

import { useTheme } from 'next-themes'
import { useEffect } from 'react'

import { BROWSER_CHROME_COLORS } from '@/lib/theme/browserChrome'

/**
 * Keeps the browser's bars on the page's theme. The `theme-color` tags of the
 * layout follow the system, which is all the server knows; once a visitor
 * picks the other theme, they'd leave light bars around a dark page.
 *
 * A tag of its own, ahead of those: the browser takes the first one that
 * applies, and React, which owns the others, never puts this one back.
 */
export function BrowserChromeColor() {
  const { resolvedTheme } = useTheme()

  useEffect(() => {
    if (resolvedTheme !== 'light' && resolvedTheme !== 'dark') {
      return
    }

    const meta = document.createElement('meta')

    meta.name = 'theme-color'
    meta.content = BROWSER_CHROME_COLORS[resolvedTheme]
    document.head.prepend(meta)

    return () => meta.remove()
  }, [resolvedTheme])

  return null
}
