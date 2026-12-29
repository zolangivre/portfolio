import Link from 'next/link'
import { ViewTransition } from 'react'

import { cardClassName, cardFrameClassName } from '@/components/ui/Card'
import { Pill } from '@/components/ui/Pill'
import { SafeImage } from '@/components/ui/SafeImage'
import type { Dictionary } from '@/lib/i18n/dictionary'
import type { JournalCardModel } from '@/lib/journalCard'
import type { Locale } from '@/lib/locale'
import { placeholderProps } from '@/lib/media'
import { MEDIA_SHARE } from '@/lib/motion/pageTransitions'

export type JournalCardLabels = Pick<Dictionary['journal'], 'featuredBadge' | 'tagsAriaLabel'>

type JournalCardProps = {
  card: JournalCardModel
  labels: JournalCardLabels
  locale: Locale
}

export function JournalCard({ card, labels, locale }: JournalCardProps) {
  const { category, cover, tags } = card

  return (
    // .card-glow's hover glow lives on an ::after — it needs an ancestor
    // without overflow-hidden (the Link below clips the cover image to its
    // rounded corners, which would clip the glow's shadow too).
    // The id is where "back to the journal" on this entry's page returns to.
    <div className={cardFrameClassName('h-full scroll-mt-28')} id={`entry-${card.slug}`}>
      <Link
        className={cardClassName({ className: 'group flex h-full flex-col overflow-hidden' })}
        data-card-link
        data-cursor="pointer"
        href={`/${locale}/journal/${card.slug}`}
      >
        <div className="relative aspect-16/10 overflow-hidden bg-surface">
          {cover ? (
            // Same name as the cover on the entry's page, which it morphs
            // into. Rounded itself: the snapshot ignores the card's clipping.
            <ViewTransition default="none" name={`journal-media-${card.slug}`} share={MEDIA_SHARE}>
              <SafeImage
                alt={cover.alt}
                {...placeholderProps(cover)}
                className="h-full w-full rounded-t-card object-cover"
                height={640}
                sizes="(min-width: 1024px) min(33vw, 375px), (min-width: 720px) 50vw, 100vw"
                src={cover.src}
                width={960}
              />
            </ViewTransition>
          ) : null}
          <div className="absolute inset-0 bg-linear-to-t from-bg/70 via-bg/5 to-transparent" />
          {category ? (
            <Pill className="absolute left-4 top-4" tone="floating">
              {category.name}
            </Pill>
          ) : null}
          {card.featured ? (
            <Pill className="absolute right-4 top-4 backdrop-blur-sm" tone="accent">
              {labels.featuredBadge}
            </Pill>
          ) : null}
        </div>

        <div className="flex flex-1 flex-col p-6 sm:p-7">
          <p className="text-label uppercase text-fg-subtle">
            {card.date}
            {card.location ? ` · ${card.location}` : null}
            {card.readingTime ? ` · ${card.readingTime}` : null}
          </p>
          <h3 className="mt-2 text-xl font-semibold text-fg">{card.title}</h3>
          {/* The wrapper takes the card's spare height, not the text: a
              stretched line-clamp box shows a fourth line under the "…". */}
          <div className="mt-3 flex-1">
            <p className="line-clamp-3 text-sm leading-7 text-fg-muted">{card.shortDescription}</p>
          </div>

          {tags.length > 0 ? (
            <ul className="mt-5 flex flex-wrap gap-2" aria-label={labels.tagsAriaLabel}>
              {tags.map((tag, index) => (
                <Pill as="li" key={`${tag}-${index}`}>
                  {tag}
                </Pill>
              ))}
            </ul>
          ) : null}
        </div>
      </Link>
    </div>
  )
}
