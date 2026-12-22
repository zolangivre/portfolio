'use client'

import { motion } from 'motion/react'
import { useState } from 'react'

import { JournalCard, type JournalCardLabels } from '@/components/cards/JournalCard'
import { RevealGroup } from '@/components/ui/RevealGroup'
import type { Dictionary } from '@/lib/i18n/dictionary'
import type { JournalCardCategory, JournalCardModel } from '@/lib/journalCard'
import type { Locale } from '@/lib/locale'
import { springPlayful } from '@/lib/motion/tokens'

// Everything here is sent to the browser with the page: card models rather
// than entries, and only the labels shown rather than the dictionary.
type JournalGridProps = {
  cards: JournalCardModel[]
  categories: JournalCardCategory[]
  labels: JournalCardLabels &
    Pick<Dictionary['journal'], 'allCategoriesLabel' | 'emptyState' | 'filterAriaLabel'>
  locale: Locale
}

/**
 * The accent pill behind the active filter: one element (shared layoutId)
 * that glides from the old choice to the new one, instead of one button
 * going dark while another lights up.
 */
function ActivePill() {
  return (
    <motion.span
      aria-hidden="true"
      className="category-filter-active"
      layoutId="journal-filter-active"
      transition={springPlayful}
    />
  )
}

export function JournalGrid({ cards, categories, labels, locale }: JournalGridProps) {
  const [activeCategoryId, setActiveCategoryId] = useState<number | null>(null)

  const visibleCards = activeCategoryId
    ? cards.filter((card) => card.category?.id === activeCategoryId)
    : cards

  return (
    <>
      {categories.length > 1 ? (
        <div aria-label={labels.filterAriaLabel} className="category-filter" role="group">
          <button
            aria-pressed={activeCategoryId === null}
            className="category-filter-item"
            data-active={activeCategoryId === null}
            onClick={() => setActiveCategoryId(null)}
            type="button"
          >
            {activeCategoryId === null ? <ActivePill /> : null}
            {labels.allCategoriesLabel}
          </button>
          {categories.map((category) => (
            <button
              aria-pressed={activeCategoryId === category.id}
              className="category-filter-item"
              data-active={activeCategoryId === category.id}
              key={category.id}
              onClick={() => setActiveCategoryId(category.id)}
              type="button"
            >
              {activeCategoryId === category.id ? <ActivePill /> : null}
              {category.name}
            </button>
          ))}
        </div>
      ) : null}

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
