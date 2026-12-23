/** Below this width, the bubbles are the small ones. */
const NARROW_PX = 600
const LABEL_HEIGHT_PX = 26
/** Baloo 2 at 15px, about: enough to keep two labels apart. */
const LABEL_CHARACTER_PX = 8.4
const MAX_SPREAD_PX = 70

const SIZES = {
  narrow: { bubble: 19, columnGap: 14, featured: 33, gap: 5, rowGap: 18 },
  wide: { bubble: 24, columnGap: 34, featured: 43, gap: 7, rowGap: 24 },
}

type Circle = { r: number; x: number; y: number }

export type ConstellationGroup = {
  /** One entry per bubble: whether it's a large one. */
  featured: boolean[]
  label: string
}

export type ConstellationLayout = {
  /** Centres and radii, group after group, in the order given. */
  bubbles: Circle[]
  height: number
  /** Centre and top of each group's label. */
  labels: { x: number; y: number }[]
}

/** The first free spot around the centre, circling outwards, no wider than `width`. */
function firstFreeSpot(placed: Circle[], r: number, gap: number, width: number): Circle {
  // A huge category grows down rather than out of the panel.
  const reach = Math.max(width / 2 - r, 0)

  for (let distance = 0; ; distance += 3) {
    for (let step = 0; step < 28; step++) {
      const angle = distance + (step / 28) * Math.PI * 2
      // Wider than tall, as the section is.
      const x = Math.cos(angle) * distance * 1.15
      const y = Math.sin(angle) * distance * 0.85

      if (
        Math.abs(x) <= reach &&
        placed.every((other) => Math.hypot(other.x - x, other.y - y) >= other.r + r + gap)
      ) {
        return { r, x, y }
      }
    }
  }
}

/** Huddles a group's circles together, its box starting at 0, 0. */
function pack(radii: number[], gap: number, width: number) {
  // The large ones take the middle; each circle keeps its place in the list.
  const order = radii.map((_, index) => index).sort((a, b) => radii[b]! - radii[a]! || a - b)
  const placed: Circle[] = []
  const circles: Circle[] = []

  for (const index of order) {
    const circle = firstFreeSpot(placed, radii[index]!, gap, width)
    placed.push(circle)
    circles[index] = circle
  }

  const left = Math.min(...circles.map(({ r, x }) => x - r))
  const top = Math.min(...circles.map(({ r, y }) => y - r))

  return {
    circles: circles.map(({ r, x, y }) => ({ r, x: x - left, y: y - top })),
    height: Math.max(...circles.map(({ r, y }) => y + r)) - top,
    width: Math.max(...circles.map(({ r, x }) => x + r)) - left,
  }
}

/**
 * Where the bubbles of the skills constellation sit: each category huddled
 * under its name, the categories in rows, like words in a centred paragraph.
 * Computed rather than simulated, so the server can tell the height it will
 * take, and the same skills always draw the same sky.
 */
export function layoutConstellation(
  groups: ConstellationGroup[],
  width: number,
): ConstellationLayout {
  const size = width < NARROW_PX ? SIZES.narrow : SIZES.wide
  const packed = groups.map(({ featured, label }) => {
    const box = pack(
      featured.map((isFeatured) => (isFeatured ? size.featured : size.bubble)),
      size.gap,
      width,
    )

    return { ...box, outerWidth: Math.max(box.width, label.length * LABEL_CHARACTER_PX) }
  })

  const rows: { items: typeof packed; width: number }[] = []

  for (const group of packed) {
    const row = rows.at(-1)

    if (row && row.width + size.columnGap + group.outerWidth <= width) {
      row.items.push(group)
      row.width += size.columnGap + group.outerWidth
    } else {
      rows.push({ items: [group], width: group.outerWidth })
    }
  }

  const bubbles: Circle[] = []
  const labels: { x: number; y: number }[] = []
  let top = 0

  for (const row of rows) {
    const height = Math.max(...row.items.map((group) => group.height))
    const spread = Math.min(Math.max(width - row.width, 0) / (row.items.length + 1), MAX_SPREAD_PX)
    let left = (width - row.width - spread * (row.items.length - 1)) / 2

    for (const group of row.items) {
      const offsetX = left + (group.outerWidth - group.width) / 2
      const offsetY = top + LABEL_HEIGHT_PX + (height - group.height) / 2

      labels.push({ x: left + group.outerWidth / 2, y: offsetY - LABEL_HEIGHT_PX })
      bubbles.push(...group.circles.map(({ r, x, y }) => ({ r, x: x + offsetX, y: y + offsetY })))
      left += group.outerWidth + size.columnGap + spread
    }

    top += height + LABEL_HEIGHT_PX + size.rowGap
  }

  return { bubbles, height: Math.max(top - size.rowGap, 0), labels }
}
