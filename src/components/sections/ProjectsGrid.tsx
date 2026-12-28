'use client'

import { Fragment, type ReactNode } from 'react'

import { CategoryFilter } from '@/components/ui/CategoryFilter'
import { RevealGroup } from '@/components/ui/RevealGroup'
import { useListFilter } from '@/hooks/useListFilter'
import type { CategoryOption } from '@/lib/categories'
import type { Dictionary } from '@/lib/i18n/dictionary'

/**
 * The card comes rendered by the server: the grid only shows or hides it, so
 * the project itself (its full text, its gallery) stays out of the page.
 */
type ProjectsGridItem = { card: ReactNode; categoryId: number | null; id: number }

type ProjectsGridProps = {
  categories: CategoryOption[]
  items: ProjectsGridItem[]
  labels: Pick<Dictionary['projects'], 'allCategoriesLabel' | 'emptyState' | 'filterAriaLabel'>
}

/** Every project, filtered by category in the browser. */
export function ProjectsGrid({ categories, items, labels }: ProjectsGridProps) {
  const [activeCategoryId, setActiveCategoryId] = useListFilter()

  const visibleItems =
    activeCategoryId === null
      ? items
      : items.filter(({ categoryId }) => categoryId === activeCategoryId)

  return (
    <>
      <CategoryFilter
        activeId={activeCategoryId}
        allLabel={labels.allCategoriesLabel}
        ariaLabel={labels.filterAriaLabel}
        categories={categories}
        onChange={setActiveCategoryId}
      />

      {visibleItems.length > 0 ? (
        <RevealGroup className="project-grid" layout scale={0.96}>
          {visibleItems.map(({ card, id }) => (
            <Fragment key={id}>{card}</Fragment>
          ))}
        </RevealGroup>
      ) : (
        <p className="empty-state">{labels.emptyState}</p>
      )}
    </>
  )
}
