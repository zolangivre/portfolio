import type { Category } from '@/payload-types'

import { compareOrderKeys } from './order'

/** A category as the filters and the cards need it. */
export type CategoryOption = { id: number; name: string }

type Categorised = { category?: Category | number | null }

/** The document's category, or null if it has none or the query didn't resolve it. */
export function resolveCategory({ category }: Categorised): Category | null {
  return typeof category === 'object' && category ? category : null
}

/** The categories in use, once each, in their admin order. */
export function categoriesInUse(docs: Categorised[]): CategoryOption[] {
  const seen = new Map<number, Category>()

  for (const doc of docs) {
    const category = resolveCategory(doc)

    if (category) {
      seen.set(category.id, category)
    }
  }

  return Array.from(seen.values())
    .sort((a, b) => compareOrderKeys(a._order, b._order) || a.name.localeCompare(b.name))
    .map(({ id, name }) => ({ id, name }))
}
