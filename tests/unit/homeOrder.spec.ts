import { describe, expect, it } from 'vitest'

import { DEFAULT_HOME_ORDER, resolveHomeOrder } from '@/lib/homeOrder'

// The order of the home page before it could be chosen.
const DEFAULT = [
  'projects',
  'experience',
  'education',
  'skills',
  'about',
  'journal',
  'testimonials',
  'contact',
]

describe('resolveHomeOrder', () => {
  it('defaults to the order the home page always had', () => {
    expect(DEFAULT_HOME_ORDER).toStrictEqual(DEFAULT)
  })

  it.each([
    ['null', null],
    ['undefined', undefined],
    ['an empty list', []],
  ])('gives the default order for %s', (_, value) => {
    expect(resolveHomeOrder(value)).toStrictEqual(DEFAULT)
  })

  it('keeps a complete order as it is', () => {
    const order = [...DEFAULT].reverse()

    expect(resolveHomeOrder(order)).toStrictEqual(order)
  })

  it('puts the missing keys last, in the default order', () => {
    expect(resolveHomeOrder(['contact', 'about'])).toStrictEqual([
      'contact',
      'about',
      'projects',
      'experience',
      'education',
      'skills',
      'journal',
      'testimonials',
    ])
  })

  it('counts a repeated key once, where it first appears', () => {
    expect(resolveHomeOrder(['contact', 'about', 'contact', 'about'])).toStrictEqual(
      resolveHomeOrder(['contact', 'about']),
    )
  })

  // The hero is not part of the list: it cannot be moved.
  it('ignores the values that name no movable section', () => {
    expect(resolveHomeOrder(['hero', 'contact', 'nowhere', '', 'about'])).toStrictEqual(
      resolveHomeOrder(['contact', 'about']),
    )
  })

  it('gives the default order when no value is known', () => {
    expect(resolveHomeOrder(['hero', 'nowhere'])).toStrictEqual(DEFAULT)
  })

  it('leaves the default order intact for the next caller', () => {
    resolveHomeOrder(['contact'])

    expect(resolveHomeOrder(null)).toStrictEqual(DEFAULT)
    expect(DEFAULT_HOME_ORDER).toStrictEqual(DEFAULT)
  })
})
