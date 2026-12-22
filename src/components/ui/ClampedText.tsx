'use client'

import { animate, useMotionValue } from 'motion/react'
import { useCallback, useEffect, useId, useRef, useState, type ReactNode } from 'react'

import { springMove } from '@/lib/motion/tokens'

/** The lines shown while folded: the same number as `line-clamp-6` below. */
const CLAMP_LINES = 6

type ClampedTextProps = {
  children: ReactNode
  className?: string
  lessLabel: string
  moreLabel: string
}

/**
 * A paragraph held to six lines, with "Read more" when there's more: one
 * long testimonial no longer stretches every card in its row to its height.
 * The button only appears when the text is actually cut.
 *
 * Opening and closing animate the height on the default spring, from wherever
 * it is right now, and the cards beside it stretch along. Reduced motion just
 * switches.
 */
export function ClampedText({ children, className, lessLabel, moreLabel }: ClampedTextProps) {
  const id = useId()
  const ref = useRef<HTMLParagraphElement>(null)
  const [expanded, setExpanded] = useState(false)
  const [clamped, setClamped] = useState(false)

  // One value for every opening and closing, so that a click mid-way hands the
  // next spring its real position and speed (as in TimelineDetails).
  const height = useMotionValue(0)

  // Open or still moving, the text isn't cut: keep the last answer so the
  // button stays there to close it.
  const measure = useCallback(() => {
    const text = ref.current

    if (text?.dataset.folded === 'true') {
      setClamped(text.scrollHeight > text.clientHeight + 1)
    }
  }, [])

  useEffect(() => {
    const text = ref.current

    if (!text) {
      return
    }

    const observer = new ResizeObserver(measure)

    measure()
    observer.observe(text)

    return () => {
      observer.disconnect()
      height.stop()
    }
  }, [height, measure])

  const toggle = () => {
    const text = ref.current

    if (!text) {
      return
    }

    const next = !expanded

    setExpanded(next)

    // At rest: from the height on screen. Moving, the value already has it.
    if (!height.isAnimating()) {
      height.jump(text.offsetHeight)
    }

    if (next) {
      text.dataset.folded = 'false'
    }

    const settle = () => {
      text.style.height = ''

      // Cut again only once it has actually arrived closed.
      if (!next) {
        text.dataset.folded = 'true'
        measure()
      }
    }

    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      height.stop()
      settle()

      return
    }

    const full = text.scrollHeight
    const folded = Math.min(full, CLAMP_LINES * parseFloat(getComputedStyle(text).lineHeight))
    // Turned around at speed, the spring runs on a little before it comes
    // back: never past the text, nor under the six lines.
    const render = (value: number) => {
      text.style.height = `${Math.min(full, Math.max(folded, value))}px`
    }

    render(height.get())
    animate(height, next ? full : folded, {
      ...springMove,
      onComplete: settle,
      onUpdate: render,
    })
  }

  return (
    <div>
      <p
        className={[className, 'overflow-hidden data-[folded=true]:line-clamp-6']
          .filter(Boolean)
          .join(' ')}
        data-folded="true"
        id={id}
        ref={ref}
      >
        {children}
      </p>
      {clamped ? (
        <button
          aria-controls={id}
          aria-expanded={expanded}
          className="link-underline mt-3 text-sm font-medium text-fg transition hover:text-accent"
          onClick={toggle}
          type="button"
        >
          {expanded ? lessLabel : moreLabel}
        </button>
      ) : null}
    </div>
  )
}
