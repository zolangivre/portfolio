import type { CSSProperties } from 'react'

/** Place in the entrance cascade at the top of a page, read by `.rise` (styles.css). */
export const riseStep = (step: number) => ({ '--rise-step': step }) as CSSProperties
