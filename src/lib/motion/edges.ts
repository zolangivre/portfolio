import { projectMomentum } from './tokens'

/** Share of speed kept when bouncing off a screen edge or another shape. */
export const RESTITUTION = 0.6
/** How fast something left past an edge comes back: half the way in 70ms. */
const EDGE_PULL_PER_SECOND = 10
/** A throw that covers this share of the way back is left to finish it. */
const NEARLY_THERE = 0.9

type Frame = {
  /** Since the last frame, in seconds. */
  dt: number
  max: number
  min: number
  position: number
  /** In px/s. */
  velocity: number
}

/**
 * Moves a shape by one frame along one axis, between the screen's edges.
 * Reaching an edge from inside, it bounces. Already past it (gliding in on
 * load, or let go there), it isn't put back in one frame: it carries on if
 * its own speed brings it in, and is eased back otherwise. The easing moves
 * it without giving it speed, so it stops at the edge.
 */
export function moveWithin({ dt, max, min, position, velocity }: Frame) {
  const next = position + velocity * dt
  const edge = Math.min(Math.max(next, min), max)

  if (next === edge) {
    return { position: next, velocity }
  }

  if (position >= min && position <= max) {
    return { position: edge, velocity: -velocity * RESTITUTION }
  }

  const gap = edge - next
  // Positive when it's heading back in.
  const speed = velocity * Math.sign(gap)

  if (projectMomentum(speed) >= Math.abs(gap) * NEARLY_THERE) {
    return { position: next, velocity }
  }

  return {
    position: next + gap * (1 - Math.exp(-EDGE_PULL_PER_SECOND * dt)),
    velocity: speed < 0 ? -velocity * RESTITUTION : velocity,
  }
}
