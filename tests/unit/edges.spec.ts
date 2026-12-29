import { describe, expect, it } from 'vitest'

import { moveWithin, RESTITUTION } from '@/lib/motion/edges'

const dt = 1 / 60
const bounds = { dt, max: 900, min: 100 }

/** Lets it run for a second, without the friction the caller applies. */
const run = (position: number, velocity: number) => {
  const path = [{ position, velocity }]

  for (let frame = 0; frame < 60; frame++) {
    path.push(moveWithin({ ...bounds, ...path[path.length - 1]! }))
  }

  return path
}

describe('moveWithin', () => {
  it('moves freely between the edges', () => {
    expect(moveWithin({ ...bounds, position: 500, velocity: 60 })).toEqual({
      position: 501,
      velocity: 60,
    })
  })

  it.each([
    ['left', 105, -600, 100, 600 * RESTITUTION],
    ['right', 895, 600, 900, -600 * RESTITUTION],
  ])('bounces off the %s edge reached from inside', (_, position, velocity, edge, rebound) => {
    expect(moveWithin({ ...bounds, position, velocity })).toEqual({
      position: edge,
      velocity: rebound,
    })
  })

  it.each([
    ['left', 30, 100],
    ['right', 970, 900],
  ])('eases back what is let go past the %s edge, and stops there', (_, start, edge) => {
    const path = run(start, 0).map(({ position }) => position)
    const steps = path.slice(1).map((position, index) => Math.abs(position - path[index]!))

    // Never the whole way in one frame, and slower and slower.
    expect(steps[0]).toBeLessThan(Math.abs(edge - start) / 4)
    expect(steps).toEqual([...steps].sort((a, b) => b - a))
    expect(path[path.length - 1]).toBeCloseTo(edge, 1)
    // On its way back it never overshoots.
    expect(path.every((position) => Math.abs(position - edge) <= Math.abs(start - edge))).toBe(true)
  })

  it('turns around what is thrown further out', () => {
    const { position, velocity } = moveWithin({ ...bounds, position: 50, velocity: -300 })

    expect(velocity).toBe(300 * RESTITUTION)
    expect(position).toBeGreaterThan(45)
  })

  it('leaves alone what glides in from off screen fast enough to get there', () => {
    expect(moveWithin({ ...bounds, position: -200, velocity: 900 })).toEqual({
      position: -185,
      velocity: 900,
    })
  })
})
