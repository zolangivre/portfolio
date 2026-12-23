import { describe, expect, it } from 'vitest'

import { layoutConstellation } from '@/lib/constellation'

const group = (label: string, featured: number, others: number) => ({
  featured: [...Array(featured).fill(true), ...Array(others).fill(false)] as boolean[],
  label,
})

/** The live site's categories, 8 of its skills featured. */
const live = [
  group('Frontend', 3, 5),
  group('Mobile', 1, 2),
  group('Backend', 2, 4),
  group('DevOps', 1, 7),
  group('Bases de données', 1, 1),
  group('Design / UI', 0, 4),
  group('Tests', 0, 5),
  group('Outils', 0, 3),
  group('Méthodes', 0, 2),
]

describe('layoutConstellation', () => {
  it.each([280, 326, 599, 600, 846])('keeps every bubble inside and apart at %ipx', (width) => {
    const { bubbles, height } = layoutConstellation(live, width)

    expect(bubbles).toHaveLength(41)

    for (const [index, a] of bubbles.entries()) {
      expect(a.x - a.r).toBeGreaterThanOrEqual(-0.01)
      expect(a.x + a.r).toBeLessThanOrEqual(width + 0.01)
      expect(a.y - a.r).toBeGreaterThanOrEqual(0)
      expect(a.y + a.r).toBeLessThanOrEqual(height + 0.01)

      for (const b of bubbles.slice(index + 1)) {
        expect(Math.hypot(a.x - b.x, a.y - b.y)).toBeGreaterThanOrEqual(a.r + b.r)
      }
    }
  })

  it('keeps the order given, the featured ones larger, wherever they are in the list', () => {
    const { bubbles } = layoutConstellation([{ featured: [false, true, false], label: 'A' }], 846)

    expect(bubbles.map(({ r }) => r)).toEqual([24, 43, 24])
  })

  it('draws smaller bubbles on a phone', () => {
    const { bubbles } = layoutConstellation([group('A', 1, 1)], 326)

    expect(bubbles.map(({ r }) => r)).toEqual([33, 19])
  })

  it('puts each label above its own bubbles', () => {
    const { bubbles, labels } = layoutConstellation([group('A', 0, 3), group('B', 1, 0)], 846)

    expect(labels).toHaveLength(2)
    expect(Math.min(...bubbles.slice(0, 3).map(({ r, y }) => y - r))).toBeGreaterThan(labels[0]!.y)
    expect(bubbles[3]!.y - bubbles[3]!.r).toBeGreaterThan(labels[1]!.y)
    expect(bubbles[3]!.x).toBeCloseTo(labels[1]!.x)
  })

  it('grows a huge category down rather than out of a phone', () => {
    const { bubbles } = layoutConstellation([group('A', 10, 40)], 280)

    expect(bubbles).toHaveLength(50)
    bubbles.forEach(({ r, x }) => {
      expect(x - r).toBeGreaterThanOrEqual(0)
      expect(x + r).toBeLessThanOrEqual(280)
    })
  })

  it('draws the same sky every time, and an empty one without skills', () => {
    expect(layoutConstellation(live, 700)).toEqual(layoutConstellation(live, 700))
    expect(layoutConstellation([], 700)).toEqual({ bubbles: [], height: 0, labels: [] })
  })
})
