import { ViewTransition, type ReactNode } from 'react'

import { PAGE_SLIDE } from '@/lib/motion/pageTransitions'

/**
 * Wraps the content of a page that takes part in the directional slides. In
 * each page.tsx, not in the layout: a layout stays mounted across
 * navigations, so nothing in it ever enters or exits.
 */
export function PageTransition({ children }: { children: ReactNode }) {
  return (
    <ViewTransition default="none" enter={PAGE_SLIDE} exit={PAGE_SLIDE}>
      {children}
    </ViewTransition>
  )
}
