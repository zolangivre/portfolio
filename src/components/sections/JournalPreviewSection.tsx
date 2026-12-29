import Link from 'next/link'

import { buttonClassName } from '@/components/ui/Button'
import { Container } from '@/components/ui/Container'
import type { Dictionary } from '@/lib/i18n/dictionary'
import { toJournalCard } from '@/lib/journalCard'
import type { Locale } from '@/lib/locale'
import { SECTION_FORWARD } from '@/lib/motion/pageTransitions'
import { featuredFirst } from '@/lib/projectOrder'
import type { SectionCopy } from '@/lib/sectionCopy'
import type { Journal } from '@/payload-types'

import { JournalCard } from '../cards/JournalCard'
import { LinkPending } from '../ui/LinkPending'
import { RevealGroup } from '../ui/RevealGroup'
import { SectionHeader } from '../ui/SectionHeader'
import { Shelf } from '../ui/Shelf'

/** One row of the grid on a desktop. */
const MAX_ENTRIES = 3

type JournalPreviewSectionProps = {
  content: SectionCopy
  dictionary: Dictionary
  entries: Journal[]
  locale: Locale
}

/** A few journal entries on the homepage, and the way to the rest. */
export function JournalPreviewSection({
  content,
  dictionary,
  entries,
  locale,
}: JournalPreviewSectionProps) {
  const { featuredBadge, shelfNavLabel, tagsAriaLabel, viewAllLabel } = dictionary.journal
  // No badge here: the featured entries come first, so it would be on every card.
  const cards = featuredFirst(entries)
    .slice(0, MAX_ENTRIES)
    .map((entry) => ({ ...toJournalCard(entry, locale, dictionary), featured: false }))

  return (
    <section aria-labelledby="journal-title" className="content-section" id="journal">
      <Container>
        <SectionHeader
          description={content.description}
          eyebrow={content.eyebrow}
          id="journal-title"
          title={content.title}
        />

        <Shelf navLabel={shelfNavLabel} titles={cards.map((card) => card.title)}>
          {/* amount 0.01: the sliver of the next card on the phone shelf has
              to be visible, as in ProjectsSection. */}
          <RevealGroup amount={0.01} className="project-grid shelf" scale={0.96}>
            {cards.map((card) => (
              <JournalCard
                card={card}
                key={card.id}
                labels={{ featuredBadge, tagsAriaLabel }}
                locale={locale}
              />
            ))}
          </RevealGroup>
        </Shelf>

        <Link
          className={buttonClassName('secondary', 'mt-8')}
          href={`/${locale}/journal`}
          transitionTypes={SECTION_FORWARD}
        >
          {viewAllLabel}
          <LinkPending />
        </Link>
      </Container>
    </section>
  )
}
