'use client'

import type { Body as MatterBody } from 'matter-js'
import { motion, useInView } from 'motion/react'
import { useEffect, useRef, useState } from 'react'

import type { Dictionary } from '@/lib/i18n/dictionary'
import { springPlayful } from '@/lib/motion/tokens'
import type { SkillItem } from '@/lib/skillItems'

import { SkillCaption } from './SkillCaption'
import { SkillLogo } from './SkillLogo'

type SkillTatamiProps = {
  items: SkillItem[]
  labels: Pick<
    Dictionary['skills'],
    'allCategoriesLabel' | 'filterAriaLabel' | 'tatamiHint' | 'usedInLabel'
  >
}

/** Worn, never perfectly round: one after the other, by index. */
const SHAPES = [
  '46% 54% 51% 49% / 53% 47% 55% 45%',
  '54% 46% 48% 52% / 46% 52% 48% 54%',
  '50% 50% 45% 55% / 55% 48% 52% 45%',
  '45% 55% 53% 47% / 48% 55% 45% 52%',
  '52% 48% 55% 45% / 50% 45% 55% 50%',
]

const STEP_MS = 1000 / 60
/** Faster than this (px per step), a pebble could cross the floor in one step. */
const MAX_SPEED = 34
/** A press that moved less than this is a tap. */
const TAP_PX = 6
/** How much a small pebble grows when its category is picked. */
const PICKED_SCALE = 1.45
/** How far a logo leans while its pebble rolls: it has to stay readable. */
const LEAN_RAD = 0.28

/**
 * "Tatami": the skills are pebbles that drop into a panel, knock into each
 * other and settle. They can be grabbed and thrown; picking a category makes
 * its pebbles jump.
 *
 * On a touch screen the panel only takes sideways drags (`touch-action:
 * pan-y`): a finger going up or down scrolls the page, even from a pebble.
 *
 * The physics engine loads as the section comes near, and stops as soon as
 * everything lies still or is off screen. With reduced motion the panel is
 * hidden (styles.css, .skills-moving) and never comes near, so nothing loads.
 */
export function SkillTatami({ items, labels }: SkillTatamiProps) {
  const rootRef = useRef<HTMLDivElement>(null)
  const stageRef = useRef<HTMLDivElement>(null)
  const jumpRef = useRef<(category: string | null) => void>(() => {})
  const near = useInView(stageRef, { margin: '600px 0px', once: true })
  const [picked, setPicked] = useState<string | null>(null)
  const [held, setHeld] = useState<SkillItem | null>(null)
  const categories = [...new Set(items.map(({ category }) => category))]

  useEffect(() => {
    const stage = stageRef.current

    if (!near || !stage) {
      return
    }

    let cancelled = false
    let stop = () => {}

    import('matter-js')
      .then(({ default: Matter }) => {
        if (!cancelled) {
          stop = play(Matter, stage)
        }
      })
      .catch((error: unknown) => {
        // The still tiles take over (styles.css).
        console.error('Failed to load the physics of the skills.', error)
        rootRef.current?.setAttribute('data-failed', '')
      })

    function play(Matter: typeof import('matter-js'), stage: HTMLDivElement) {
      const { Bodies, Body, Composite, Constraint, Engine, Sleeping } = Matter
      const engine = Engine.create({ enableSleeping: true })
      engine.gravity.y = 1.15

      let width = stage.clientWidth
      let height = stage.clientHeight
      let walls: MatterBody[] = []

      const pebbles = Array.from(stage.querySelectorAll<HTMLElement>('.skill-pebble')).map(
        (el, index) => {
          const item = items[index]!
          const r = el.offsetWidth / 2
          // Spread over the width and one above the other: they rain in.
          const across = ((index * 0.618) % 1) * (width - r * 2) + r
          const body = Bodies.circle(across, -r - ((index * 17) % items.length) * r * 1.1, r, {
            angle: index,
            density: 0.001,
            friction: 0.35,
            frictionAir: 0.006,
            restitution: 0.42,
          })

          return {
            body,
            el,
            face: el.querySelector<HTMLElement>('.skill-pebble-face')!,
            item,
            r,
            scale: 1,
            skin: el.querySelector<HTMLElement>('.skill-pebble-skin')!,
          }
        },
      )
      type Pebble = (typeof pebbles)[number]

      const build = () => {
        Composite.remove(engine.world, walls)
        const options = { friction: 0.6, isStatic: true }
        // Tall, and open at the top: a pebble thrown up comes back down.
        walls = [
          Bodies.rectangle(width / 2, height + 100, width + 800, 200, options),
          Bodies.rectangle(-100, height / 2 - 2000, 200, height + 5000, options),
          Bodies.rectangle(width + 100, height / 2 - 2000, 200, height + 5000, options),
        ]
        Composite.add(engine.world, walls)
      }

      build()
      Composite.add(
        engine.world,
        pebbles.map(({ body }) => body),
      )

      let frame = 0
      let last = 0
      let late = 0
      let visible = false
      let drag: {
        grip: ReturnType<typeof Constraint.create>
        moved: boolean
        pebble: Pebble
        pointerId: number
        x: number
        y: number
      } | null = null

      const step = (time: number) => {
        // At most three steps to catch up: past that, slow down instead.
        late = Math.min(late + time - last, STEP_MS * 3)
        last = time

        while (late >= STEP_MS) {
          Engine.update(engine, STEP_MS)
          late -= STEP_MS

          for (const { body } of pebbles) {
            const { x, y } = body.velocity
            const speed = Math.hypot(x, y)

            if (speed > MAX_SPEED) {
              Body.setVelocity(body, { x: (x / speed) * MAX_SPEED, y: (y / speed) * MAX_SPEED })
            }
          }
        }

        for (const { body, el, face, r, scale, skin } of pebbles) {
          el.style.transform = `translate3d(${(body.position.x - r).toFixed(1)}px, ${(body.position.y - r).toFixed(1)}px, 0) scale(${scale})`
          skin.style.rotate = `${body.angle.toFixed(3)}rad`
          face.style.rotate = `${(Math.sin(body.angle) * LEAN_RAD).toFixed(3)}rad`
        }

        const moving = drag !== null || pebbles.some(({ body }) => !body.isSleeping)
        frame = moving && visible ? requestAnimationFrame(step) : 0
      }

      const run = () => {
        if (frame === 0 && visible) {
          last = performance.now()
          frame = requestAnimationFrame(step)
        }
      }

      const wakeAll = () => {
        // One that leaves may be what holds the others up.
        pebbles.forEach(({ body }) => Sleeping.set(body, false))
        run()
      }

      const resize = (pebble: Pebble, scale: number) => {
        if (pebble.scale !== scale) {
          Body.scale(pebble.body, scale / pebble.scale, scale / pebble.scale)
          pebble.scale = scale
        }
      }

      const hop = ({ body }: Pebble, speed: number) => {
        // Towards the middle, where there's room.
        const inward = ((width / 2 - body.position.x) / width) * 10
        Body.setVelocity(body, { x: inward + (Math.random() - 0.5) * 4, y: -speed })
        Body.setAngularVelocity(body, (Math.random() - 0.5) * 0.3)
      }

      jumpRef.current = (category) => {
        wakeAll()

        for (const pebble of pebbles) {
          const isPicked = pebble.item.category === category
          resize(pebble, isPicked && !pebble.item.featured ? PICKED_SCALE : 1)

          if (isPicked) {
            hop(pebble, 15 + Math.random() * 7)
          }
        }
      }

      const pointIn = (event: PointerEvent) => {
        const box = stage.getBoundingClientRect()

        return {
          x: Math.min(Math.max(event.clientX - box.left, 0), width),
          y: Math.min(Math.max(event.clientY - box.top, 0), height),
        }
      }

      const onPointerDown = (event: PointerEvent) => {
        const el = event.target instanceof Element ? event.target.closest('.skill-pebble') : null
        const pebble = pebbles.find((candidate) => candidate.el === el)

        if (!pebble || drag || event.button !== 0) {
          return
        }

        if (event.pointerType === 'mouse') {
          // No text selection starting under the pebble being grabbed.
          event.preventDefault()
        }

        const point = pointIn(event)
        const { position } = pebble.body
        const grip = Constraint.create({
          bodyB: pebble.body,
          damping: 0.12,
          length: 0,
          pointA: point,
          pointB: { x: point.x - position.x, y: point.y - position.y },
          stiffness: 0.18,
        })

        Composite.add(engine.world, grip)
        drag = {
          grip,
          moved: false,
          pebble,
          pointerId: event.pointerId,
          x: event.clientX,
          y: event.clientY,
        }
        stage.setPointerCapture(event.pointerId)
        stage.dataset.grabbing = ''
        wakeAll()
      }

      const onPointerMove = (event: PointerEvent) => {
        if (!drag || event.pointerId !== drag.pointerId) {
          return
        }

        drag.grip.pointA = pointIn(event)
        drag.moved ||= Math.hypot(event.clientX - drag.x, event.clientY - drag.y) > TAP_PX
      }

      const onPointerEnd = (event: PointerEvent) => {
        if (!drag || event.pointerId !== drag.pointerId) {
          return
        }

        const { grip, moved, pebble } = drag

        Composite.remove(engine.world, grip)
        drag = null
        delete stage.dataset.grabbing

        // `pointercancel` is the browser taking the finger for a scroll.
        if (event.type === 'pointerup') {
          setHeld(pebble.item)

          if (!moved) {
            hop(pebble, 13)
          }
        }

        wakeAll()
      }

      const sizes = new ResizeObserver(() => {
        if (stage.clientWidth === width && stage.clientHeight === height) {
          return
        }

        width = stage.clientWidth
        height = stage.clientHeight

        if (width === 0) {
          return
        }

        build()

        for (const pebble of pebbles) {
          // Crossing the phone breakpoint resizes the pebbles (styles.css).
          const r = pebble.el.offsetWidth / 2
          Body.scale(pebble.body, r / pebble.r, r / pebble.r)
          pebble.r = r
          Body.setPosition(pebble.body, {
            x: Math.min(Math.max(pebble.body.position.x, r), width - r),
            y: Math.min(pebble.body.position.y, height - r),
          })
        }

        wakeAll()
      })
      const sight = new IntersectionObserver(
        ([entry]) => {
          visible = Boolean(entry?.isIntersecting)
          run()
        },
        { threshold: 0.2 },
      )

      sizes.observe(stage)
      sight.observe(stage)
      stage.addEventListener('pointerdown', onPointerDown)
      stage.addEventListener('pointermove', onPointerMove)
      stage.addEventListener('pointerup', onPointerEnd)
      stage.addEventListener('pointercancel', onPointerEnd)

      return () => {
        cancelAnimationFrame(frame)
        sizes.disconnect()
        sight.disconnect()
        stage.removeEventListener('pointerdown', onPointerDown)
        stage.removeEventListener('pointermove', onPointerMove)
        stage.removeEventListener('pointerup', onPointerEnd)
        stage.removeEventListener('pointercancel', onPointerEnd)
        delete stage.dataset.grabbing
        jumpRef.current = () => {}
        Engine.clear(engine)
      }
    }

    return () => {
      cancelled = true
      stop()
    }
  }, [items, near])

  const pick = (category: string | null) => {
    setPicked(category)
    setHeld(null)
    jumpRef.current(category)
  }

  return (
    <div className="skills-moving" ref={rootRef}>
      {categories.length > 1 ? (
        <div aria-label={labels.filterAriaLabel} className="category-filter" role="group">
          {[null, ...categories].map((category) => (
            <button
              aria-pressed={picked === category}
              className="category-filter-item"
              data-active={picked === category}
              key={category ?? ''}
              onClick={() => pick(category)}
              type="button"
            >
              {picked === category ? (
                <motion.span
                  aria-hidden="true"
                  className="category-filter-active"
                  layoutId="skills-filter-active"
                  transition={springPlayful}
                />
              ) : null}
              {category ?? labels.allCategoriesLabel}
            </button>
          ))}
        </div>
      ) : null}
      <p className="sr-only">
        {items
          .filter(({ category }) => picked === null || category === picked)
          .map(({ name }) => name)
          .join(', ')}
      </p>
      <div aria-hidden="true" className="skill-stage skill-tatami" ref={stageRef}>
        {near
          ? items.map((item, index) => (
              <span
                className="skill-pebble"
                data-cursor="pointer"
                data-featured={item.featured}
                data-picked={picked === null ? undefined : picked === item.category}
                key={item.id}
                title={item.name}
              >
                <span
                  className="skill-pebble-skin"
                  style={{ borderRadius: SHAPES[index % SHAPES.length] }}
                />
                <span className="skill-pebble-face">
                  <SkillLogo className="skill-pebble-logo" item={item} size={48} />
                  {item.featured ? <span>{item.name}</span> : null}
                </span>
              </span>
            ))
          : null}
      </div>
      <SkillCaption hint={labels.tatamiHint} item={held} usedInLabel={labels.usedInLabel} />
    </div>
  )
}
