import type { Metadata } from 'next'
import { notFound } from 'next/navigation'

import { JournalGrid } from '@/components/sections/JournalGrid'
import { BackLink } from '@/components/ui/BackLink'
import { Container } from '@/components/ui/Container'
import { PageTransition } from '@/components/ui/PageTransition'
import { SectionHeader } from '@/components/ui/SectionHeader'
import { categoriesInUse } from '@/lib/categories'
import { getDictionary } from '@/lib/i18n/dictionary'
import { toJournalCard } from '@/lib/journalCard'
import { defaultLocale, locales, type Locale } from '@/lib/locale'
import {
  getGlobalSettings,
  getJournalEntries,
  getSectionsContent,
  getSectionsVisibility,
} from '@/lib/queries'
import { lexicalToPlainText } from '@/lib/richText'
import { resolveSectionCopy } from '@/lib/sectionCopy'
import { pageMetadata } from '@/lib/seo'
import { ReadingProgress } from '@/components/ui/ReadingProgress'

// Safety net only — see the note in the locale layout. Freshness comes from
// the tag-based revalidation in Payload's afterChange hooks.
export const revalidate = 86400

type PageParams = { locale: string }

export async function generateMetadata({
  params,
}: {
  params: Promise<PageParams>
}): Promise<Metadata> {
  const { locale: rawLocale } = await params
  const locale: Locale = locales.includes(rawLocale as Locale)
    ? (rawLocale as Locale)
    : defaultLocale
  const dictionary = getDictionary(locale)
  const [sectionsContent, settings] = await Promise.all([
    getSectionsContent(locale),
    getGlobalSettings(locale),
  ])
  const content = resolveSectionCopy(sectionsContent?.journal, dictionary.journal)

  return pageMetadata({
    description: lexicalToPlainText(content.description),
    locale,
    path: '/journal',
    siteName: settings?.name,
    title: content.title,
    type: 'website',
  })
}

export default async function JournalPage({ params }: { params: Promise<PageParams> }) {
  const { locale: rawLocale } = await params
  const locale: Locale = locales.includes(rawLocale as Locale)
    ? (rawLocale as Locale)
    : defaultLocale
  const dictionary = getDictionary(locale)

  const sections = await getSectionsVisibility(locale)

  if (sections?.journal === false) {
    notFound()
  }

  const [entries, sectionsContent] = await Promise.all([
    getJournalEntries(locale),
    getSectionsContent(locale),
  ])
  const content = resolveSectionCopy(sectionsContent?.journal, dictionary.journal)
  const { allCategoriesLabel, emptyState, featuredBadge, filterAriaLabel, tagsAriaLabel } =
    dictionary.journal

  return (
    <>
      <ReadingProgress />
      <PageTransition>
        <section aria-labelledby="journal-title" className="content-section">
          <Container>
            <BackLink home={{ href: `/${locale}#journal`, label: dictionary.nav.backHomeLabel }} />
            <div className="mt-6">
              <SectionHeader
                as="h1"
                description={content.description}
                eyebrow={content.eyebrow}
                id="journal-title"
                reveal={false}
                title={content.title}
              />
            </div>
            <JournalGrid
              cards={entries.map((entry) => toJournalCard(entry, locale, dictionary))}
              categories={categoriesInUse(entries)}
              labels={{
                allCategoriesLabel,
                emptyState,
                featuredBadge,
                filterAriaLabel,
                tagsAriaLabel,
              }}
              locale={locale}
            />
          </Container>
        </section>
      </PageTransition>
    </>
  )
}
