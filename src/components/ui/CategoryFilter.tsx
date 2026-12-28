'use client'

import { motion } from 'motion/react'
import { useId } from 'react'

import type { CategoryOption } from '@/lib/categories'
import { springPlayful } from '@/lib/motion/tokens'

type CategoryFilterProps = {
  /** `null` for all of them. */
  activeId: number | null
  allLabel: string
  ariaLabel: string
  categories: CategoryOption[]
  onChange: (id: number | null) => void
}

/**
 * The accent pill behind the active filter: one element (shared layoutId)
 * that glides from the old choice to the new one, instead of one button
 * going dark while another lights up. The id is per filter: with a common one
 * the pill would fly from one page's filter to the next page's.
 */
function ActivePill({ layoutId }: { layoutId: string }) {
  return (
    <motion.span
      aria-hidden="true"
      className="category-filter-active"
      layoutId={layoutId}
      transition={springPlayful}
    />
  )
}

/** The category buttons above a grid. With a single category, nothing to choose. */
export function CategoryFilter({
  activeId,
  allLabel,
  ariaLabel,
  categories,
  onChange,
}: CategoryFilterProps) {
  const pillId = useId()

  if (categories.length < 2) {
    return null
  }

  return (
    <div aria-label={ariaLabel} className="category-filter" role="group">
      {[{ id: null, name: allLabel }, ...categories].map(({ id, name }) => (
        <button
          aria-pressed={activeId === id}
          className="category-filter-item"
          data-active={activeId === id}
          key={id ?? 'all'}
          onClick={() => onChange(id)}
          type="button"
        >
          {activeId === id ? <ActivePill layoutId={pillId} /> : null}
          {name}
        </button>
      ))}
    </div>
  )
}
