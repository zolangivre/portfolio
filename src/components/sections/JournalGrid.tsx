'use client'

import { JournalCard, type JournalCardLabels } from '@/components/cards/JournalCard'
import { CategoryFilter } from '@/components/ui/CategoryFilter'
import { RevealGroup } from '@/components/ui/RevealGroup'
import { useListFilter } from '@/hooks/useListFilter'
import type { CategoryOption } from '@/lib/categories'
import type { Dictionary } from '@/lib/i18n/dictionary'
import type { JournalCardModel } from '@/lib/journalCard'
import type { Locale } from '@/lib/locale'

// Everything here is sent to the browser with the page: card models rather
// than entries, and only the labels shown rather than the dictionary.
type JournalGridProps = {
  cards: JournalCardModel[]
  categories: CategoryOption[]
  labels: JournalCardLabels &
    Pick<Dictionary['journal'], 'allCategoriesLabel' | 'emptyState' | 'filterAriaLabel'>
  locale: Locale
}

export function JournalGrid({ cards, categories, labels, locale }: JournalGridProps) {
  const [activeCategoryId, setActiveCategoryId] = useListFilter()

  const visibleCards = activeCategoryId
    ? cards.filter((card) => card.category?.id === activeCategoryId)
    : cards

  return (
    <>
      <CategoryFilter
        activeId={activeCategoryId}
        allLabel={labels.allCategoriesLabel}
        ariaLabel={labels.filterAriaLabel}
        categories={categories}
        onChange={setActiveCategoryId}
      />

      {visibleCards.length > 0 ? (
        <RevealGroup className="project-grid" layout scale={0.96}>
          {visibleCards.map((card) => (
            <JournalCard card={card} key={card.id} labels={labels} locale={locale} />
          ))}
        </RevealGroup>
      ) : (
        <p className="empty-state">{labels.emptyState}</p>
      )}
    </>
  )
}
