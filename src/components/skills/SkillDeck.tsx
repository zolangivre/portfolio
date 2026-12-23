'use client'

import { useInView } from 'motion/react'
import { useEffect, useRef, useState } from 'react'

import { buttonClassName } from '@/components/ui/Button'
import type { Dictionary } from '@/lib/i18n/dictionary'
import type { SkillItem } from '@/lib/skillItems'

import { SkillLogo } from './SkillLogo'

type SkillDeckProps = {
  /** The featured ones: a card each. */
  items: SkillItem[]
  labels: Pick<
    Dictionary['skills'],
    'cardsHint' | 'nextCardLabel' | 'previousCardLabel' | 'usedInLabel'
  >
}

type Pose = { rotate: number; scale: number; x: number; y: number }
type Card = Pose & {
  el: HTMLElement
  index: number
  target: Pose
  velocity: Pose
}

const POSE_KEYS = ['x', 'y', 'rotate', 'scale'] as const
/** Let go past this, or faster than this, the card is thrown. */
const THROW_PX = 90
const THROW_PX_PER_MS = 0.45
/** Long enough to clear the pack before it goes back in underneath. */
const CLEAR_MS = 230
const STEP_MS = 1000 / 60

/**
 * "Paquet de cartes": the featured skills as a fan of cards. The top one is
 * flicked aside, then slips under the pack; the buttons do the same, both ways.
 * Only takes sideways drags, so a finger can still scroll the page from it.
 */
export function SkillDeck({ items, labels }: SkillDeckProps) {
  const boxRef = useRef<HTMLDivElement>(null)
  const movesRef = useRef<{ next: () => void; previous: () => void } | null>(null)
  const near = useInView(boxRef, { margin: '600px 0px', once: true })
  const inView = useInView(boxRef, { amount: 0.3, once: true })
  const [top, setTop] = useState(0)

  useEffect(() => {
    const box = boxRef.current

    if (!inView || !box) {
      return
    }

    const deck: Card[] = Array.from(box.querySelectorAll<HTMLElement>('.skill-playing-card')).map(
      (el, index) => ({
        el,
        index,
        rotate: 0,
        scale: 1,
        target: { rotate: 0, scale: 1, x: 0, y: 0 },
        velocity: { rotate: 0, scale: 0, x: 0, y: 0 },
        x: 0,
        // Dealt from under the panel.
        y: box.clientHeight,
      }),
    )
    let frame = 0
    let last = 0
    let late = 0
    let timer: ReturnType<typeof setTimeout> | undefined
    let drag: {
      card: Card
      pointerId: number
      samples: { t: number; x: number }[]
      startX: number
      startY: number
      x: number
      y: number
    } | null = null

    const place = () => {
      const count = deck.length
      const cardWidth = deck[0]?.el.offsetWidth ?? 0
      const spread =
        count > 1 ? Math.min(Math.max(box.clientWidth - cardWidth - 70, 0) / (count - 1), 92) : 0
      const wide = spread > 40

      deck.forEach((card, position) => {
        card.target = {
          rotate: (position - 0.6) * (wide ? 3.1 : 2.4),
          scale: 1 - position * 0.022,
          x: position * spread - ((count - 1) / 2) * spread,
          y: Math.pow(position, 1.25) * (wide ? 2.6 : 1.2),
        }
        card.el.style.zIndex = String(count - position)
        card.el.dataset.top = String(position === 0)
      })
      setTop(deck[0]?.index ?? 0)
    }

    const step = (time: number) => {
      let moving = false
      late = Math.min(late + time - last, 50)
      last = time

      while (late >= STEP_MS) {
        late -= STEP_MS

        for (const card of deck) {
          if (drag?.card === card) {
            continue
          }

          for (const key of POSE_KEYS) {
            card.velocity[key] = (card.velocity[key] + (card.target[key] - card[key]) * 0.055) * 0.8
            card[key] += card.velocity[key]
          }
        }
      }

      for (const card of deck) {
        moving ||=
          drag?.card === card ||
          POSE_KEYS.some(
            (key) =>
              Math.abs(card.velocity[key]) > 0.01 || Math.abs(card.target[key] - card[key]) > 0.05,
          )
        card.el.style.transform = `translate3d(${card.x.toFixed(1)}px, ${card.y.toFixed(1)}px, 0) rotate(${card.rotate.toFixed(2)}deg) scale(${card.scale.toFixed(3)})`
      }

      frame = moving ? requestAnimationFrame(step) : 0
    }

    const run = () => {
      if (frame === 0) {
        last = performance.now()
        late = 0
        frame = requestAnimationFrame(step)
      }
    }

    // Aside first, and only then under or over the others.
    const send = (card: Card, direction: number, land: () => void) => {
      if (timer !== undefined || deck.length < 2) {
        return
      }

      card.target = {
        rotate: direction * 15,
        scale: 1,
        x: direction * Math.min(box.clientWidth * 0.42 + 60, 520),
        y: -24,
      }
      timer = setTimeout(() => {
        timer = undefined
        land()
        place()
        run()
      }, CLEAR_MS)
      run()
    }

    const next = (direction = 1) => send(deck[0]!, direction, () => deck.push(deck.shift()!))
    const previous = () => send(deck.at(-1)!, -1, () => deck.unshift(deck.pop()!))

    movesRef.current = { next: () => next(), previous }

    const onPointerDown = (event: PointerEvent) => {
      const el =
        event.target instanceof Element ? event.target.closest('.skill-playing-card') : null
      const card = deck.find((candidate) => candidate.el === el)

      if (!card || drag || timer !== undefined || event.button !== 0) {
        return
      }

      if (card !== deck[0]) {
        // One from the fan comes to the front.
        send(card, 1, () => {
          deck.splice(deck.indexOf(card), 1)
          deck.unshift(card)
        })

        return
      }

      if (event.pointerType === 'mouse') {
        event.preventDefault()
      }

      box.setPointerCapture(event.pointerId)
      drag = {
        card,
        pointerId: event.pointerId,
        samples: [{ t: event.timeStamp, x: event.clientX }],
        startX: event.clientX,
        startY: event.clientY,
        x: card.x,
        y: card.y,
      }
      run()
    }

    const onPointerMove = (event: PointerEvent) => {
      if (!drag || event.pointerId !== drag.pointerId) {
        return
      }

      const { card, samples, startX, startY } = drag
      card.x = drag.x + event.clientX - startX
      card.y = drag.y + event.clientY - startY
      card.rotate = card.target.rotate + (event.clientX - startX) * 0.045
      samples.push({ t: event.timeStamp, x: event.clientX })
      drag.samples = samples.filter(({ t }) => event.timeStamp - t <= 80)
    }

    const onPointerEnd = (event: PointerEvent) => {
      if (!drag || event.pointerId !== drag.pointerId) {
        return
      }

      const { card, samples, startX } = drag
      const first = samples[0]!
      const elapsed = event.timeStamp - first.t
      const speed = samples.length > 1 && elapsed > 0 ? (event.clientX - first.x) / elapsed : 0
      const distance = event.clientX - startX
      drag = null

      // It leaves the hand at the hand's speed.
      card.velocity = { rotate: 0, scale: 0, x: speed * STEP_MS, y: 0 }

      if (event.type === 'pointerup') {
        if (Math.abs(speed) > THROW_PX_PER_MS) {
          next(Math.sign(speed))
        } else if (Math.abs(distance) > THROW_PX) {
          next(Math.sign(distance))
        }
      }

      run()
    }

    const sizes = new ResizeObserver(() => {
      if (box.clientWidth > 0) {
        place()
        run()
      }
    })

    place()
    run()
    box.dataset.dealt = ''
    sizes.observe(box)
    box.addEventListener('pointerdown', onPointerDown)
    box.addEventListener('pointermove', onPointerMove)
    box.addEventListener('pointerup', onPointerEnd)
    box.addEventListener('pointercancel', onPointerEnd)

    return () => {
      cancelAnimationFrame(frame)
      clearTimeout(timer)
      sizes.disconnect()
      box.removeEventListener('pointerdown', onPointerDown)
      box.removeEventListener('pointermove', onPointerMove)
      box.removeEventListener('pointerup', onPointerEnd)
      box.removeEventListener('pointercancel', onPointerEnd)
      movesRef.current = null
    }
  }, [inView, items])

  const current = items[top] ?? items[0]
  const usedIn = ({ projects }: SkillItem) =>
    projects.length > 0
      ? `${labels.usedInLabel} ${projects.map(({ title }) => title).join(', ')}`
      : null
  const describe = (item: SkillItem) => [item.name, usedIn(item)].filter(Boolean).join('. ')

  return (
    <div className="skills-moving">
      <div aria-hidden="true" className="skill-stage skill-deck" ref={boxRef}>
        {near
          ? items.map((item) => (
              <div className="skill-playing-card" data-cursor="pointer" key={item.id}>
                <div className="skill-playing-card-art">
                  <SkillLogo
                    className="h-22 w-22"
                    fallback={
                      <span className="font-display text-7xl font-bold text-accent-ink">
                        {[...item.name][0]}
                      </span>
                    }
                    item={item}
                    size={88}
                  />
                </div>
                <h4 className="mb-1">{item.name}</h4>
                <p className="mb-0 line-clamp-3 text-sm text-fg-muted">
                  {usedIn(item) ?? item.category}
                </p>
              </div>
            ))
          : null}
      </div>
      <p className="skill-caption">{labels.cardsHint}</p>
      {items.length > 1 ? (
        <div className="mt-2 flex items-center justify-center gap-3">
          <button
            aria-label={labels.previousCardLabel}
            className={buttonClassName('secondary', 'min-h-11 min-w-11')}
            onClick={() => movesRef.current?.previous()}
            type="button"
          >
            <span aria-hidden="true">←</span>
          </button>
          <span aria-hidden="true" className="min-w-14 text-center tabular-nums text-fg-muted">
            {top + 1} / {items.length}
          </span>
          <button
            aria-label={labels.nextCardLabel}
            className={buttonClassName('secondary', 'min-h-11 min-w-11')}
            onClick={() => movesRef.current?.next()}
            type="button"
          >
            <span aria-hidden="true">→</span>
          </button>
        </div>
      ) : null}
      {/* The cards themselves are hidden from screen readers, stacked as they are. */}
      <p aria-live="polite" className="sr-only">
        {current ? describe(current) : null}
      </p>
      <p className="sr-only">{items.map(({ name }) => name).join(', ')}</p>
    </div>
  )
}
