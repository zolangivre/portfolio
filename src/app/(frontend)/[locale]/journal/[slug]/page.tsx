import type { Metadata } from 'next'
import { notFound, permanentRedirect } from 'next/navigation'
import { ViewTransition } from 'react'

import { AdjacentNav } from '@/components/ui/AdjacentNav'
import { AnimatedTitle } from '@/components/ui/AnimatedTitle'
import { BackLink } from '@/components/ui/BackLink'
import { Container } from '@/components/ui/Container'
import { JsonLd } from '@/components/seo/JsonLd'
import { Divider } from '@/components/ui/Divider'
import { Entrance } from '@/components/ui/Entrance'
import { FadeImage } from '@/components/ui/FadeImage'
import { MediaGallery } from '@/components/ui/MediaGallery'
import { MediaHalo } from '@/components/ui/MediaHalo'
import { Pill } from '@/components/ui/Pill'
import { ReadingProgress } from '@/components/ui/ReadingProgress'
import { PageAccent } from '@/components/ui/PageAccent'
import { PageTransition } from '@/components/ui/PageTransition'
import { Reveal } from '@/components/ui/Reveal'
import { RichText } from '@/components/ui/RichText'
import { getAdjacentBySlug } from '@/lib/adjacent'
import { getDictionary } from '@/lib/i18n/dictionary'
import { defaultLocale, locales, type Locale } from '@/lib/locale'
import { getImageSrc, getMediaUrl, placeholderProps } from '@/lib/media'
import { readingTimeLabel } from '@/lib/richText'
import { MEDIA_SHARE } from '@/lib/motion/pageTransitions'
import { riseStep } from '@/lib/motion/rise'
import {
  getGlobalSettings,
  getJournalEntries,
  getJournalEntry,
  getRedirectDestination,
  getSectionsVisibility,
} from '@/lib/queries'
import { journalJsonLd, pageMetadata } from '@/lib/seo'
import type { Media } from '@/payload-types'

// Safety net only — see the note in the locale layout. Freshness comes from
// the tag-based revalidation in Payload's afterChange hooks.
export const revalidate = 86400

const siteUrl = process.env.NEXT_PUBLIC_SITE_URL ?? 'http://localhost:3000'

type PageParams = { locale: string; slug: string }

function resolveLocale(locale: string): Locale {
  return locales.includes(locale as Locale) ? (locale as Locale) : defaultLocale
}

// Pinned to UTC: the date is a stored calendar day, and formatting it in
// the visitor's own time zone can land on the day before or after — and
// differ from the server render this has to hydrate against.
const dateFormatters: Record<Locale, Intl.DateTimeFormat> = {
  fr: new Intl.DateTimeFormat('fr', {
    day: 'numeric',
    month: 'long',
    timeZone: 'UTC',
    year: 'numeric',
  }),
  en: new Intl.DateTimeFormat('en', {
    day: 'numeric',
    month: 'long',
    timeZone: 'UTC',
    year: 'numeric',
  }),
}

export async function generateStaticParams() {
  const params: PageParams[] = []

  for (const locale of locales) {
    const entries = await getJournalEntries(locale)
    for (const entry of entries) {
      params.push({ locale, slug: entry.slug })
    }
  }

  return params
}

export async function generateMetadata({
  params,
}: {
  params: Promise<PageParams>
}): Promise<Metadata> {
  const { locale: rawLocale, slug } = await params
  const locale = resolveLocale(rawLocale)
  const [entry, settings] = await Promise.all([
    getJournalEntry(slug, locale),
    getGlobalSettings(locale),
  ])

  if (!entry) {
    return {}
  }

  // The share image comes from `opengraph-image.tsx`: the SEO tab's image or
  // the cover photo, under the entry's title.
  return pageMetadata({
    description: entry.meta?.description || entry.shortDescription,
    locale,
    path: `/journal/${entry.slug}`,
    publishedTime: entry.date,
    siteName: settings?.name,
    title: entry.meta?.title || entry.title,
    type: 'article',
  })
}

export default async function JournalEntryPage({ params }: { params: Promise<PageParams> }) {
  const { locale: rawLocale, slug } = await params
  const locale = resolveLocale(rawLocale)
  const dictionary = getDictionary(locale)
  const [sections, settings] = await Promise.all([
    getSectionsVisibility(locale),
    getGlobalSettings(locale),
  ])

  if (sections?.journal === false) {
    notFound()
  }

  const entry = await getJournalEntry(slug, locale)

  if (!entry) {
    // An old URL of a renamed or removed entry may have a redirect.
    const destination = await getRedirectDestination(`/${locale}/journal/${slug}`)
    if (destination) permanentRedirect(destination)
    notFound()
  }

  const imageUrl = getMediaUrl(entry.coverImage)
  // The same cover for <Image>, with the copies its srcSet can pick from.
  const imageSrc = getImageSrc(entry.coverImage)
  const coverImage = typeof entry.coverImage === 'object' ? entry.coverImage : null
  const imageAlt = coverImage ? coverImage.alt : entry.title
  const coverWidth = coverImage?.width ?? 1600
  const coverHeight = coverImage?.height ?? 900
  const categoryLabel =
    typeof entry.category === 'object' && entry.category ? entry.category.name : null
  const formattedDate = dateFormatters[locale].format(new Date(entry.date))
  const readingTime = readingTimeLabel(entry.content, dictionary.journal.readingTime)
  const gallery = (entry.gallery ?? []).filter(
    (item): item is Media => typeof item === 'object' && item !== null,
  )

  // Same query — and so the same order — as the journal index, so "previous"
  // and "next" match the list the visitor came from.
  const { previous, next } = getAdjacentBySlug(await getJournalEntries(locale), entry.slug)
  const toAdjacentItem = (adjacent: typeof previous) =>
    adjacent
      ? {
          href: `/${locale}/journal/${adjacent.slug}`,
          imageAlt:
            typeof adjacent.coverImage === 'object' && adjacent.coverImage
              ? adjacent.coverImage.alt
              : adjacent.title,
          imageUrl: getImageSrc(adjacent.coverImage),
          meta: dateFormatters[locale].format(new Date(adjacent.date)),
          title: adjacent.title,
          transitionName: `journal-media-${adjacent.slug}`,
        }
      : null

  return (
    <>
      <PageAccent color={entry.accentColor} />
      <PageTransition>
        <article className="content-section">
          <JsonLd
            data={journalJsonLd({
              authorName: settings?.name,
              date: entry.date,
              description: entry.meta?.description || entry.shortDescription,
              imageUrl: getMediaUrl(entry.meta?.image) ?? imageUrl,
              locale,
              siteUrl,
              slug: entry.slug,
              title: entry.title,
              updatedAt: entry.updatedAt,
            })}
          />
          <ReadingProgress />
          <Container>
            {/* In CSS, with the first paint: in a <Reveal>, the top of the page
            stays hidden until hydration. */}
            <Entrance className="rise">
              <BackLink
                // Back to this one's own card, not the top of the page: the image
                // morphs back into it, and a card far down isn't left off-screen.
                cardId={`entry-${entry.slug}`}
                home={{ href: `/${locale}#journal`, label: dictionary.nav.backHomeLabel }}
                list={{
                  href: `/${locale}/journal#entry-${entry.slug}`,
                  label: dictionary.journal.backLabel,
                }}
              />
            </Entrance>

            <Entrance className="rise" style={riseStep(1)}>
              {categoryLabel ? <p className="eyebrow mt-6">{categoryLabel}</p> : null}
              <AnimatedTitle title={entry.title} />
              <p className="text-sm font-medium uppercase tracking-label text-fg-subtle">
                {formattedDate}
                {entry.location ? ` · ${entry.location}` : null}
                {readingTime ? ` · ${readingTime}` : null}
              </p>
            </Entrance>

            {/* Not wrapped in <Reveal>: the card's cover lands here (named as in
            JournalCard), and a view transition snapshots it as the page
            commits — mid-fade, it would morph into an empty box. */}
            {imageSrc ? (
              // Never taller than 70% of the screen: whole on a laptop, the width
              // shrinking to keep the photo's proportions, centred. The width is
              // worked out from them: left on `auto`, it is 0 until the file
              // arrives, and the page then drops by the height of the photo.
              <div
                className="media-halo-frame relative isolate mx-auto mt-8"
                style={{ width: `min(100%, calc(70svh * ${coverWidth / coverHeight}))` }}
              >
                {entry.accentColor ? <MediaHalo preview={coverImage?.placeholder} /> : null}
                <ViewTransition
                  default="none"
                  name={`journal-media-${entry.slug}`}
                  share={MEDIA_SHARE}
                >
                  <FadeImage
                    {...placeholderProps(coverImage)}
                    alt={imageAlt}
                    className="block h-auto max-h-[70svh] w-full rounded-card bg-surface object-contain"
                    fetchPriority="high"
                    height={coverHeight}
                    loading="eager"
                    sizes="(min-width: 1200px) 1160px, 100vw"
                    src={imageSrc}
                    width={coverWidth}
                  />
                </ViewTransition>
              </div>
            ) : null}

            <Divider />

            <Reveal>
              <RichText content={entry.content} />
            </Reveal>

            {entry.tags && entry.tags.length > 0 ? (
              <Reveal>
                <ul
                  className="mt-8 flex flex-wrap gap-2"
                  aria-label={dictionary.journal.tagsAriaLabel}
                >
                  {entry.tags.map((tag, index) => (
                    <Pill as="li" key={`${tag.value}-${index}`}>
                      {tag.value}
                    </Pill>
                  ))}
                </ul>
              </Reveal>
            ) : null}

            {gallery.length > 0 ? (
              <>
                <Divider />
                <Reveal>
                  <MediaGallery
                    images={gallery.map((media) => ({
                      id: `media-${media.id}`,
                      src: getImageSrc(media) ?? '',
                      alt: media.alt,
                      mimeType: media.mimeType,
                      placeholder: 'placeholder' in media ? media.placeholder : null,
                      width: media.width ?? undefined,
                      height: media.height ?? undefined,
                    }))}
                    labels={dictionary.lightbox}
                  />
                </Reveal>
              </>
            ) : null}

            {previous || next ? (
              <>
                <Divider />
                <Reveal>
                  <AdjacentNav
                    ariaLabel={dictionary.journal.adjacentNavAriaLabel}
                    next={toAdjacentItem(next)}
                    nextLabel={dictionary.journal.nextEntryLabel}
                    previous={toAdjacentItem(previous)}
                    previousLabel={dictionary.journal.previousEntryLabel}
                  />
                </Reveal>
              </>
            ) : null}
          </Container>
        </article>
      </PageTransition>
    </>
  )
}
