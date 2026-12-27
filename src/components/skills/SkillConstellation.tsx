'use client'

import { useInView } from 'motion/react'
import {
  useEffect,
  useMemo,
  useRef,
  useState,
  type CSSProperties,
  type FocusEvent,
  type PointerEvent,
} from 'react'

import { layoutConstellation } from '@/lib/constellation'
import type { Dictionary } from '@/lib/i18n/dictionary'
import type { SkillItem, SkillProject } from '@/lib/skillItems'

import { SkillCaption } from './SkillCaption'
import { SkillLogo } from './SkillLogo'

type SkillConstellationProps = {
  items: SkillItem[]
  labels: Pick<Dictionary['skills'], 'constellationHint' | 'projectsLabel' | 'usedInLabel'>
}

type Choice = { id: number; type: 'project' | 'skill' }
type Point = { x: number; y: number }
type Measures = {
  /** The middle of each project's left edge, by id, from the field's corner. */
  anchors: Record<number, Point>
  width: number
}

/** Field widths to reserve the height for until the real one is known. */
const PHONE_FIELD_PX = 326
const DESKTOP_FIELD_PX = 866
const PICKED_SCALE = 1.3
/** The bubbles of a picked project: many at once, so each grows less. */
const LINKED_SCALE = 1.1
/** Kept between a bubble that grows and the ones it pushes. */
const ELBOW_ROOM_PX = 5

const sameChoice = (a: Choice | null, b: Choice | null) => a?.id === b?.id && a?.type === b?.type

/**
 * "Constellation": the skills are bubbles huddled by category. Pointing at one
 * makes it grow, its neighbours give way, and lines run to the projects it was
 * used in; pointing at a project does the reverse. A click keeps the choice.
 *
 * Phones have no room for the lines, the projects being a screen lower: there
 * the caption, which sticks to the bottom of the screen, names them instead
 * (styles.css). Nothing moves until something is pointed at, and under reduced
 * motion the bubbles only change colour.
 */
export function SkillConstellation({ items, labels }: SkillConstellationProps) {
  const stageRef = useRef<HTMLDivElement>(null)
  const fieldRef = useRef<HTMLDivElement>(null)
  const near = useInView(stageRef, { margin: '600px 0px', once: true })
  const inView = useInView(stageRef, { amount: 0.15, once: true })
  const [measures, setMeasures] = useState<Measures | null>(null)
  const [pointed, setPointed] = useState<Choice | null>(null)
  const [kept, setKept] = useState<Choice | null>(null)
  const active = pointed ?? kept

  const groups = useMemo(
    () =>
      [...new Set(items.map(({ category }) => category))].map((label) => ({
        featured: items.filter(({ category }) => category === label).map((item) => item.featured),
        label,
      })),
    [items],
  )
  const projects = useMemo(() => {
    const byId = new Map<number, SkillProject>()
    items.forEach((item) => item.projects.forEach((project) => byId.set(project.id, project)))

    return [...byId.values()]
  }, [items])
  const layout = useMemo(
    () => (measures ? layoutConstellation(groups, measures.width) : null),
    [groups, measures],
  )
  const reserved = useMemo(
    () => ({
      desktop: Math.ceil(layoutConstellation(groups, DESKTOP_FIELD_PX).height),
      phone: Math.ceil(layoutConstellation(groups, PHONE_FIELD_PX).height),
    }),
    [groups],
  )

  const isLit = (item: SkillItem) =>
    active !== null &&
    (active.type === 'skill'
      ? item.id === active.id
      : item.projects.some(({ id }) => id === active.id))
  const activeItem =
    active?.type === 'skill' ? (items.find(({ id }) => id === active.id) ?? null) : null
  const activeProject =
    active?.type === 'project' ? projects.find(({ id }) => id === active.id) : undefined

  // Where the field and the projects are, now and whenever they move.
  useEffect(() => {
    const field = fieldRef.current
    const stage = stageRef.current

    if (!near || !field || !stage) {
      return
    }

    const observer = new ResizeObserver(() => {
      const origin = field.getBoundingClientRect()

      if (origin.width === 0) {
        return
      }

      const anchors: Record<number, Point> = {}

      stage.querySelectorAll<HTMLElement>('[data-project]').forEach((el) => {
        const box = el.getBoundingClientRect()
        anchors[Number(el.dataset.project)] = {
          x: box.left - origin.left,
          y: box.top - origin.top + box.height / 2,
        }
      })
      setMeasures({ anchors, width: field.clientWidth })
    })

    observer.observe(field)
    observer.observe(stage)

    return () => observer.disconnect()
  }, [near])

  // The bubbles' springs. Only runs while one of them still moves.
  const springsRef = useRef<
    { scale: number; vs: number; vx: number; vy: number; x: number; y: number }[]
  >([])

  useEffect(() => {
    const field = fieldRef.current

    if (!field || !layout) {
      return
    }

    const elements = Array.from(field.querySelectorAll<HTMLElement>('.skill-bubble'))
    const still = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    const isNew = springsRef.current.length !== elements.length

    if (isNew) {
      springsRef.current = elements.map(() => ({
        scale: still ? 1 : 0,
        vs: 0,
        vx: 0,
        vy: 0,
        x: 0,
        y: 0,
      }))
    }

    const springs = springsRef.current
    const targets = items.map((item) => {
      if (!inView && !still) {
        return 0
      }

      const lit =
        active !== null &&
        (active.type === 'skill'
          ? item.id === active.id
          : item.projects.some(({ id }) => id === active.id))

      return lit && !still ? (active!.type === 'skill' ? PICKED_SCALE : LINKED_SCALE) : 1
    })
    let frame = 0
    let last = performance.now()
    let late = 0
    let steps = 0

    const draw = () => {
      springs.forEach(({ scale, x, y }, index) => {
        elements[index]!.style.transform =
          `translate3d(${x.toFixed(2)}px, ${y.toFixed(2)}px, 0) scale(${Math.max(scale, 0).toFixed(3)})`
      })
    }

    if (still) {
      springs.forEach((spring) => Object.assign(spring, { scale: 1, x: 0, y: 0 }))
      draw()

      return
    }

    // One step of a 60Hz spring; `x` and `y` are how far from home it is.
    const advance = () => {
      let moving = false
      steps += 1

      springs.forEach((spring, index) => {
        // They come in one after the other, the first time.
        if (spring.scale === 0 && steps < index * 0.35) {
          moving = true

          return
        }

        spring.vs = (spring.vs + (targets[index]! - spring.scale) * 0.16) * 0.72
        spring.scale += spring.vs
        spring.vx -= spring.x * 0.09
        spring.vy -= spring.y * 0.09
      })

      springs.forEach((a, i) => {
        if (a.scale <= 1.02) {
          return
        }

        const homeA = layout.bubbles[i]!

        springs.forEach((b, j) => {
          if (i === j) {
            return
          }

          const homeB = layout.bubbles[j]!
          const dx = homeB.x + b.x - homeA.x - a.x
          const dy = homeB.y + b.y - homeA.y - a.y
          const distance = Math.hypot(dx, dy) || 1
          const overlap = homeA.r * a.scale + homeB.r * b.scale + ELBOW_ROOM_PX - distance

          if (overlap > 0) {
            b.vx += (dx / distance) * overlap * 0.16
            b.vy += (dy / distance) * overlap * 0.16
          }
        })
      })

      springs.forEach((spring) => {
        spring.vx *= 0.74
        spring.vy *= 0.74
        spring.x += spring.vx
        spring.y += spring.vy
        moving ||= Math.abs(spring.vx) + Math.abs(spring.vy) + Math.abs(spring.vs) * 60 > 0.04
      })

      return moving
    }

    const step = (time: number) => {
      let moving = true
      late = Math.min(late + time - last, 50)
      last = time

      while (late >= 1000 / 60) {
        moving = advance()
        late -= 1000 / 60
      }

      draw()
      frame = moving ? requestAnimationFrame(step) : 0
    }

    draw()
    frame = requestAnimationFrame(step)

    return () => cancelAnimationFrame(frame)
  }, [active, inView, items, layout])

  const point = (choice: Choice) => ({
    onBlur: () => setPointed(null),
    onClick: () => {
      // The choice may already be shown by the pointer or the focus.
      setPointed(null)
      setKept((current) => (sameChoice(current, choice) ? null : choice))
    },
    onFocus: (event: FocusEvent<HTMLElement>) => {
      if (event.currentTarget.matches(':focus-visible')) {
        setPointed(choice)
      }
    },
    onPointerEnter: (event: PointerEvent) => {
      if (event.pointerType === 'mouse') {
        setPointed(choice)
      }
    },
    onPointerLeave: (event: PointerEvent) => {
      if (event.pointerType === 'mouse') {
        setPointed(null)
      }
    },
  })

  let labelIndex = -1

  return (
    <div>
      <div className="skill-stage skill-sky" data-active={active !== null} ref={stageRef}>
        <div
          className="skill-sky-field"
          ref={fieldRef}
          style={
            {
              '--sky-desktop': `${reserved.desktop}px`,
              '--sky-phone': `${reserved.phone}px`,
              height: layout ? `${Math.ceil(layout.height)}px` : undefined,
              minHeight: layout ? 0 : undefined,
            } as CSSProperties
          }
        >
          {layout && active ? (
            <svg aria-hidden="true" className="skill-sky-links">
              {items.flatMap((item, index) => {
                if (!isLit(item)) {
                  return []
                }

                const { r, x, y } = layout.bubbles[index]!
                const startX = x + r * (active.type === 'skill' ? PICKED_SCALE : LINKED_SCALE)

                return item.projects
                  .filter(({ id }) => active.type === 'skill' || id === active.id)
                  .flatMap(({ id }) => {
                    const end = measures?.anchors[id]

                    if (!end) {
                      return []
                    }

                    const half = startX + (end.x - startX) / 2

                    return (
                      <path
                        d={`M${startX} ${y}C${half} ${y} ${half} ${end.y} ${end.x} ${end.y}`}
                        key={`${item.id}-${id}`}
                        pathLength={1}
                      />
                    )
                  })
              })}
            </svg>
          ) : null}
          {layout
            ? items.map((item, index) => {
                const { r, x, y } = layout.bubbles[index]!
                const isFirst = index === 0 || items[index - 1]!.category !== item.category
                const label = isFirst ? layout.labels[(labelIndex += 1)]! : null
                const lit = isLit(item)

                return (
                  <span className="contents" key={item.id}>
                    {label ? (
                      <span className="skill-sky-label" style={{ left: label.x, top: label.y }}>
                        {item.category}
                      </span>
                    ) : null}
                    <button
                      aria-label={item.name}
                      aria-pressed={sameChoice(kept, { id: item.id, type: 'skill' })}
                      className="skill-bubble"
                      data-featured={item.featured}
                      data-lit={lit}
                      style={
                        {
                          '--bubble': `${r * 2}px`,
                          left: x - r,
                          top: y - r,
                        } as CSSProperties
                      }
                      // Tab stops at the ones that lead somewhere.
                      tabIndex={item.projects.length > 0 ? 0 : -1}
                      type="button"
                      {...point({ id: item.id, type: 'skill' })}
                    >
                      <SkillLogo className="skill-bubble-logo" item={item} size={48} />
                      {item.featured ? <span>{item.name}</span> : null}
                    </button>
                  </span>
                )
              })
            : null}
          {/* The bubbles need the width of the field: until then, their names. */}
          {layout ? null : <p className="sr-only">{items.map(({ name }) => name).join(', ')}</p>}
        </div>
        {projects.length > 0 ? (
          <div aria-label={labels.projectsLabel} className="skill-sky-projects" role="group">
            {projects.map(({ id, title }) => (
              <button
                aria-pressed={sameChoice(kept, { id, type: 'project' })}
                className="skill-sky-project"
                data-lit={
                  active !== null &&
                  (active.type === 'project'
                    ? active.id === id
                    : (activeItem?.projects.some((project) => project.id === id) ?? false))
                }
                data-project={id}
                key={id}
                type="button"
                {...point({ id, type: 'project' })}
              >
                {title}
              </button>
            ))}
          </div>
        ) : null}
      </div>
      <SkillCaption
        hint={labels.constellationHint}
        item={activeItem}
        project={
          activeProject
            ? {
                // The same technology can sit in two categories.
                skills: [...new Set(items.filter(isLit).map(({ name }) => name))],
                to: activeProject,
              }
            : null
        }
        usedInLabel={labels.usedInLabel}
      />
    </div>
  )
}
