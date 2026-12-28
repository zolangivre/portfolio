import { describe, expect, it } from 'vitest'

import { categoriesInUse } from '@/lib/categories'
import type { Category } from '@/payload-types'

/** The categories the journal and the projects filters offer. */

const category = (id: number, name: string, order?: string): Category =>
  ({ _order: order, id, name, slug: `categorie-${id}` }) as Category

const inCategory = (value: Category | number | null | undefined) => ({ category: value })

describe('categoriesInUse', () => {
  it('lists each category once, by drag-and-drop order then name', () => {
    const travel = category(1, 'Voyage', 'a0')
    const sport = category(2, 'Sport', 'a1')
    const events = category(3, 'Événements', 'a2')
    const discoveries = category(4, 'Découvertes', 'a2')
    // Never ordered: after all the others.
    const awards = category(5, 'Accomplissements')

    expect(
      categoriesInUse([awards, events, sport, travel, discoveries, sport, travel].map(inCategory)),
    ).toStrictEqual([
      { id: 1, name: 'Voyage' },
      { id: 2, name: 'Sport' },
      { id: 4, name: 'Découvertes' },
      { id: 3, name: 'Événements' },
      { id: 5, name: 'Accomplissements' },
    ])
  })

  it('leaves out categories that are missing or were not resolved', () => {
    expect(
      categoriesInUse([7, null, undefined, category(2, 'Sport', 'a1')].map(inCategory)),
    ).toStrictEqual([{ id: 2, name: 'Sport' }])
  })

  it('is empty without documents', () => {
    expect(categoriesInUse([])).toStrictEqual([])
  })
})
