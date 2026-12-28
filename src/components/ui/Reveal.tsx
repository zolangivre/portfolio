'use client'

import { motion } from 'motion/react'
import { useState, type ReactNode } from 'react'

import { DURATION_REVEAL, EASE_OUT_PREMIUM } from '@/lib/motion/tokens'
import { isReturning } from '@/lib/navigationMemory'

type RevealProps = {
  children: ReactNode
  className?: string
  delay?: number
  once?: boolean
  scale?: number
  y?: number
}

// Opacity and transform only: an animated `filter: blur()` re-rasterizes the
// whole element on every frame, and this wraps large images.
//
// No entrance on a page the visitor comes back to: they have seen it, and the
// place they left would open empty.
export function Reveal({
  children,
  className,
  delay = 0,
  once = true,
  scale,
  y = 18,
}: RevealProps) {
  const [returning] = useState(isReturning)

  return (
    <motion.div
      className={className}
      initial={returning ? false : { opacity: 0, y, scale }}
      transition={{ delay, duration: DURATION_REVEAL, ease: EASE_OUT_PREMIUM }}
      viewport={{ margin: '-80px', once }}
      whileInView={{ opacity: 1, y: 0, scale: scale !== undefined ? 1 : undefined }}
    >
      {children}
    </motion.div>
  )
}
