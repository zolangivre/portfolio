'use client'

import { animate, useMotionValue } from 'motion/react'
import { useEffect, useId, useRef, useState, type ReactNode } from 'react'

import { springMove } from '@/lib/motion/tokens'
import type { TimelineFoldHint } from '@/lib/timelineFold'

type TimelineDetailsProps = {
  children: ReactNode
  /** Whether it folds until measured (timelineFoldHint, from the text's length). */
  foldHint: TimelineFoldHint
  hideLabel: string
  showLabel: string
}

/** Where the fold lands when there's no first block to measure. */
const FALLBACK_FOLD_PX = 80
/** The fold never lands lower than ~5 lines, when the text is one long paragraph. */
const MAX_FOLD_PX = 140
/** Content barely taller than the fold isn't worth a button. */
const SLACK_PX = 24
/**
 * From 720px a line holds twice the words and a card costs far less of the
 * screen: only a description that runs well past the fold (an internship's
 * project-by-project account, not a school's one paragraph) is folded.
 */
const WIDE_SLACK_PX = 240
const WIDE_QUERY = '(min-width: 720px)'

/**
 * While folded, the blocks entirely below the fold are hidden by the mask and
 * the max-height but would still take keyboard focus (a link in a hidden
 * paragraph) and be read out: `inert` takes them out until it opens.
 */
function syncInert(body: HTMLElement, foldable: boolean) {
  const fold = parseFloat(body.style.getPropertyValue('--fold-height')) || FALLBACK_FOLD_PX
  const folded = foldable && body.dataset.folded === 'true'

  for (const block of body.querySelectorAll<HTMLElement>('.rich-text > *')) {
    block.toggleAttribute('inert', folded && block.offsetTop >= fold)
  }
}

/**
 * The description of an experience or a school, folded: its first paragraph
 * shows — the summary — with "Show details" to open the rest. One longer
 * than five lines or so is cut there, and fades out. Long narratives cost
 * several screens each on a phone, and more than one on a laptop; this keeps
 * the timeline scannable and the detail one tap away.
 *
 * Opening and closing animate the height on the default spring, from
 * wherever it is right now — tap again mid-way and it turns around without
 * a jump. Reduced motion just switches. It has to be `height`, layout cost
 * included: the entries below move with it, and a scale would squash the text.
 */
export function TimelineDetails({
  children,
  foldHint,
  hideLabel,
  showLabel,
}: TimelineDetailsProps) {
  const id = useId()
  const bodyRef = useRef<HTMLDivElement>(null)
  // One value for every opening and closing, so that a tap mid-way hands the
  // next spring its real position and speed. Animating the element's height
  // instead, each tap started from a made-up speed: the spring went below
  // zero (a height the browser ignores: it froze) or far past the text.
  const height = useMotionValue(0)
  const [expanded, setExpanded] = useState(false)
  // Whether there's anything beyond the fold; null until measured, while
  // the server's guess (foldHint) decides, so the first paint already folds
  // what will stay folded.
  const [foldable, setFoldable] = useState<boolean | null>(null)
  // Whether the fold cuts through the first block. Between two blocks there's
  // nothing to fade out. True until measured, like the server's first paint.
  const [cut, setCut] = useState(true)

  // The fold sits under the first block of the text (its opening paragraph).
  useEffect(() => {
    const body = bodyRef.current

    if (!body) {
      return
    }

    const measure = () => {
      const blocks = [...body.querySelectorAll<HTMLElement>('.rich-text > *')]
      // Not a blank line left at the top: it's a line tall, and folding under
      // it would show nothing.
      const first = blocks.find(
        (block) => block.textContent?.trim() || block.querySelector('img, video'),
      )
      const firstEnd = (first && first.offsetTop + first.offsetHeight) || FALLBACK_FOLD_PX
      const fold = Math.min(MAX_FOLD_PX, firstEnd)

      body.style.setProperty('--fold-height', `${fold}px`)
      const slack = window.matchMedia(WIDE_QUERY).matches ? WIDE_SLACK_PX : SLACK_PX

      const isFoldable = body.scrollHeight > fold + slack

      setFoldable(isFoldable)
      setCut(firstEnd > MAX_FOLD_PX)
      syncInert(body, isFoldable)
    }

    measure()
    // Watches the text, not the body: the body's own height is what the
    // open/close animation changes every frame; the text only resizes when
    // the width does.
    const observer = new ResizeObserver(measure)
    const content = body.firstElementChild

    observer.observe(content ?? body)

    return () => {
      observer.disconnect()
      height.stop()
    }
  }, [height])

  const toggle = () => {
    const body = bodyRef.current

    if (!body) {
      return
    }

    const next = !expanded
    const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches

    setExpanded(next)

    // At rest: from the height on screen. Moving, the value already has it.
    if (!height.isAnimating()) {
      height.jump(body.getBoundingClientRect().height)
    }

    if (next) {
      body.dataset.folded = 'false'
      syncInert(body, true)
    }

    if (reduceMotion) {
      height.stop()
      body.style.height = ''
      body.dataset.folded = next ? 'false' : 'true'
      syncInert(body, true)

      return
    }

    const fold = parseFloat(body.style.getPropertyValue('--fold-height')) || FALLBACK_FOLD_PX
    const full = body.scrollHeight
    // Turned around at speed, the spring runs on a little before it comes
    // back: never past the text, nor under the fold.
    const render = (value: number) => {
      body.style.height = `${Math.min(full, Math.max(fold, value))}px`
    }

    render(height.get())
    animate(height, next ? full : fold, {
      ...springMove,
      // Only the last tap's animation gets here: a newer one replaces it.
      onComplete: () => {
        body.style.height = ''

        // Folded only once it has actually arrived closed.
        if (!next) {
          body.dataset.folded = 'true'
          syncInert(body, true)
        }
      },
      onUpdate: render,
    })
  }

  return (
    <div
      className="timeline-details"
      data-cut={cut}
      data-expanded={expanded}
      data-foldable={foldable ?? foldHint}
    >
      <div className="timeline-details-body" data-folded="true" id={id} ref={bodyRef}>
        {children}
      </div>
      <button
        aria-controls={id}
        aria-expanded={expanded}
        className="timeline-details-toggle"
        onClick={toggle}
        type="button"
      >
        {expanded ? hideLabel : showLabel}
        <svg aria-hidden="true" fill="none" height="14" viewBox="0 0 24 24" width="14">
          <path
            d="m6 9 6 6 6-6"
            stroke="currentColor"
            strokeLinecap="round"
            strokeLinejoin="round"
            strokeWidth="2.2"
          />
        </svg>
      </button>
    </div>
  )
}
