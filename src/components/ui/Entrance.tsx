'use client'

import { useState, type CSSProperties, type ReactNode } from 'react'

import { isReturning } from '@/lib/navigationMemory'

type EntranceProps = {
  as?: 'div' | 'span'
  'aria-hidden'?: 'true'
  children: ReactNode
  className?: string
  style?: CSSProperties
}

/**
 * An element that enters in CSS (`.rise`, `.rise-solid` and `.typed-letters`
 * in styles.css), so with the first paint. JavaScript only takes the entrance
 * away: as in Reveal, there is none on a page the visitor comes back to.
 */
export function Entrance({ as: Tag = 'div', ...props }: EntranceProps) {
  const [returning] = useState(isReturning)

  return <Tag {...props} data-returning={returning ? '' : undefined} />
}
