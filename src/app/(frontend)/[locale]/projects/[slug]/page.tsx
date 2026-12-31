import type { Metadata } from 'next'
import { notFound, permanentRedirect } from 'next/navigation'
import { ViewTransition } from 'react'

import { AdjacentNav } from '@/components/ui/AdjacentNav'
import { AnimatedTitle } from '@/components/ui/AnimatedTitle'
import { BackLink } from '@/components/ui/BackLink'
import { buttonClassName } from '@/components/ui/Button'
import { presentTechnologies, TechChip } from '@/components/ui/TechChip'
import { Container } from '@/components/ui/Container'
import { DeviceMockup } from '@/components/ui/DeviceMockup'
import { Divider } from '@/components/ui/Divider'
import { Entrance } from '@/components/ui/Entrance'
import { MediaGallery } from '@/components/ui/MediaGallery'
import { MediaHalo } from '@/components/ui/MediaHalo'
import { ProjectLogo } from '@/components/ui/ProjectLogo'
import { SafeImage } from '@/components/ui/SafeImage'
import { JsonLd } from '@/components/seo/JsonLd'
import { PageAccent } from '@/components/ui/PageAccent'
import { PageTransition } from '@/components/ui/PageTransition'
import { Reveal } from '@/components/ui/Reveal'
import { RichText } from '@/components/ui/RichText'
import { getAdjacentBySlug } from '@/lib/adjacent'
import { getDictionary } from '@/lib/i18n/dictionary'
import { defaultLocale, locales, type Locale } from '@/lib/locale'
import {
  asMediaDoc,
  getImageSrc,
  getMediaUrl,
  getPosterSize,
  getPosterUrl,
  getRelationUrl,
  isVideo,
  placeholderProps,
} from '@/lib/media'
import { MEDIA_SHARE } from '@/lib/motion/pageTransitions'
import { riseStep } from '@/lib/motion/rise'
import {
  getAllProjects,
  getGlobalSettings,
  getProject,
  getRedirectDestination,
  getSectionsVisibility,
} from '@/lib/queries'
import { featuredFirst } from '@/lib/projectOrder'
import { pageMetadata, projectJsonLd } from '@/lib/seo'
import { ReadingProgress } from '@/components/ui/ReadingProgress'

// Safety net only — see the note in the locale layout. Freshness comes from
// the tag-based revalidation in Payload's afterChange hooks.
export const revalidate = 86400

const siteUrl = process.env.NEXT_PUBLIC_SITE_URL ?? 'http://localhost:3000'

type PageParams = { locale: string; slug: string }

function resolveLocale(locale: string): Locale {
  return locales.includes(locale as Locale) ? (locale as Locale) : defaultLocale
}

export async function generateStaticParams() {
  const params: PageParams[] = []

  for (const locale of locales) {
    const projects = await getAllProjects(locale)
    for (const project of projects) {
      params.push({ locale, slug: project.slug })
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
  const [project, settings] = await Promise.all([
    getProject(slug, locale),
    getGlobalSettings(locale),
  ])

  if (!project) {
    return {}
  }

  // The share image comes from `opengraph-image.tsx`, which also renders the
  // SEO tab's image when one is picked.
  return pageMetadata({
    description: project.meta?.description || project.shortDescription,
    locale,
    path: `/projects/${project.slug}`,
    siteName: settings?.name,
    title: project.meta?.title || project.title,
    type: 'website',
  })
}

export default async function ProjectDetailPage({ params }: { params: Promise<PageParams> }) {
  const { locale: rawLocale, slug } = await params
  const locale = resolveLocale(rawLocale)
  const dictionary = getDictionary(locale)
  const [sections, settings] = await Promise.all([
    getSectionsVisibility(locale),
    getGlobalSettings(locale),
  ])

  if (sections?.projects === false) {
    notFound()
  }

  const project = await getProject(slug, locale)

  if (!project) {
    // An old URL of a renamed or removed project may have a redirect.
    const destination = await getRedirectDestination(`/${locale}/projects/${slug}`)
    if (destination) permanentRedirect(destination)
    notFound()
  }

  const imageUrl = getMediaUrl(project.coverImage)
  const darkImageUrl = getMediaUrl(project.coverImageDark)
  // The same covers for <SafeImage>, with the copies its srcSet can pick from.
  const imageSrc = getImageSrc(project.coverImage)
  const darkImageSrc = getImageSrc(project.coverImageDark)
  const imageAlt =
    typeof project.coverImage === 'object' && project.coverImage
      ? project.coverImage.alt
      : project.title
  // The opener prefers a screenshot framed in the device the project was built
  // for — the same device its card shows, so the two morph into each other.
  // The cover (usually a logo) then sits next to the title; without a mockup
  // it stays the opener, as on the card.
  const mockupFrame =
    project.mockupFrame && project.mockupFrame !== 'none' ? project.mockupFrame : null
  // Only whether there is anything to frame — DeviceMockup resolves which of
  // the two uploads to show, and everything that follows from that.
  const mockupUrl = getRelationUrl(project.mockupImage) ?? getRelationUrl(project.mockupImageDark)
  const categoryLabel =
    typeof project.category === 'object' && project.category ? project.category.name : null
  const statusLabel = project.status
    ? (dictionary.projects.statusLabels[project.status] ?? project.status)
    : null
  const technologies = presentTechnologies(project.technologies)
  // The live site first: when a project is online, that is the link to follow.
  // Keyed by row, as two links may share an address. A draft in preview can hold
  // rows still missing their label or address: those are left out.
  const externalLinks = [
    { href: project.liveUrl, key: 'live', label: dictionary.projects.liveLabel },
    ...(project.links ?? []).map((link, index) => ({
      href: link.url,
      key: link.id ?? `link-${index}`,
      label: link.label ? `${link.label} ↗` : null,
    })),
    { href: project.githubUrl, key: 'github', label: dictionary.projects.githubLabel },
  ].flatMap(({ href, key, label }) => (href && label ? [{ href, key, label }] : []))
  // Both collections can be dropped in the same gallery, and their ids are
  // independent sequences — so the key has to carry the collection too, or a
  // media and a video that happen to share an id collide in the React list.
  const gallery = (project.gallery ?? []).flatMap((item) => {
    const doc = asMediaDoc(item)

    return doc ? [{ doc, key: `${item.relationTo}-${doc.id}` }] : []
  })

  // Same query and the same order as the projects page (featured first),
  // so "previous" and "next" match the list the visitor came from.
  const { previous, next } = getAdjacentBySlug(
    featuredFirst(await getAllProjects(locale)),
    project.slug,
  )
  const toAdjacentItem = (adjacent: typeof previous) => {
    if (!adjacent) {
      return null
    }

    const adjacentCategory =
      typeof adjacent.category === 'object' && adjacent.category ? adjacent.category.name : null

    return {
      href: `/${locale}/projects/${adjacent.slug}`,
      imageAlt:
        typeof adjacent.coverImage === 'object' && adjacent.coverImage
          ? adjacent.coverImage.alt
          : adjacent.title,
      imageUrl: getImageSrc(adjacent.coverImage),
      darkImageUrl: getImageSrc(adjacent.coverImageDark),
      meta: [adjacentCategory, adjacent.year].filter(Boolean).join(' · ') || null,
      title: adjacent.title,
    }
  }

  return (
    <>
      <PageAccent color={project.accentColor} />
      <PageTransition>
        <article className="content-section">
          <JsonLd
            data={projectJsonLd({
              authorName: settings?.name,
              description: project.meta?.description || project.shortDescription,
              imageUrl: getMediaUrl(project.meta?.image) ?? imageUrl,
              locale,
              siteUrl,
              slug: project.slug,
              technologies: technologies.flatMap((technology) =>
                typeof technology === 'object' && technology?.name ? [technology.name] : [],
              ),
              title: project.title,
              year: project.year,
            })}
          />
          <ReadingProgress />
          <Container>
            {/* The top of the page enters in CSS, with the first paint: in a
            <Reveal> it stays hidden until hydration. The logo only moves, as
            the largest paint must never start from `opacity: 0` (styles.css).
            On phones the logo can't share the title's line — the column
            is too narrow — so it takes the free end of this one. */}
            <div className="flex items-center justify-between gap-4">
              <Entrance className="rise flex">
                <BackLink
                  // Back to this one's own card, not the top of the page: the image
                  // morphs back into it, and a card far down isn't left off-screen.
                  cardId={`project-${project.slug}`}
                  home={{ href: `/${locale}#projects`, label: dictionary.nav.backHomeLabel }}
                  list={{
                    href: `/${locale}/projects#project-${project.slug}`,
                    label: dictionary.projects.backLabel,
                  }}
                />
              </Entrance>
              {mockupFrame && mockupUrl ? (
                <Entrance as="span" className="rise-solid sm:hidden">
                  <ProjectLogo
                    className="h-10 max-w-32"
                    eager
                    image={project.coverImage}
                    imageDark={project.coverImageDark}
                    size={128}
                  />
                </Entrance>
              ) : null}
            </div>

            {/* With a mockup as the opener, the cover — a transparent logo —
              takes the free space to the right of the title instead (above
              the title on phones, see the back link). */}
            <div className="mt-6 flex items-start justify-between gap-6 sm:gap-10">
              <Entrance className="rise min-w-0 flex-1" style={riseStep(1)}>
                {categoryLabel || project.year || statusLabel ? (
                  <p className="eyebrow">
                    {[categoryLabel, project.year, statusLabel].filter(Boolean).join(' · ')}
                  </p>
                ) : null}
                <AnimatedTitle title={project.title} />
                {project.shortDescription ? (
                  <p className="text-sm font-medium uppercase tracking-label text-fg-subtle">
                    {project.shortDescription}
                  </p>
                ) : null}
                {/* The way out to the real thing sits with the title, not
                  under the whole write-up: it's the first thing a visitor
                  wants from a project that is online. The first link is the
                  page's one primary action. The buttons inherit the wrapping:
                  a long label with no space would overflow a phone. */}
                {externalLinks.length > 0 ? (
                  <div className="mt-6 flex flex-wrap gap-3 text-center wrap-anywhere">
                    {externalLinks.map((link, index) => (
                      <a
                        className={buttonClassName(index === 0 ? 'primary' : 'secondary')}
                        href={link.href}
                        key={link.key}
                        rel="noreferrer"
                        target="_blank"
                      >
                        {link.label}
                      </a>
                    ))}
                  </div>
                ) : null}
              </Entrance>
              {mockupFrame && mockupUrl ? (
                <Entrance
                  as="span"
                  className="rise-solid hidden shrink-0 self-center sm:block"
                  style={riseStep(1)}
                >
                  <ProjectLogo
                    className="h-24 max-w-56 lg:h-28 lg:max-w-64"
                    eager
                    image={project.coverImage}
                    imageDark={project.coverImageDark}
                    size={256}
                  />
                </Entrance>
              ) : null}
            </div>

            {/* Not wrapped in <Reveal>: this is where the card's device or
            cover lands (named as in ProjectCard), and the browser snapshots
            it the moment the page commits — mid-fade, it would morph into an
            empty box. SafeImage for the cover, with no fade, for the same reason. */}
            {mockupFrame && mockupUrl ? (
              <DeviceMockup
                eager
                fallbackAlt={project.title}
                frame={mockupFrame}
                halo={Boolean(project.accentColor)}
                image={project.mockupImage}
                imageDark={project.mockupImageDark}
                transitionName={`project-media-${project.slug}`}
                videoLabels={{
                  pause: dictionary.video.pauseLabel,
                  play: dictionary.video.playLabel,
                }}
              />
            ) : imageUrl || darkImageUrl ? (
              <div className="media-halo-frame relative isolate mt-8">
                {project.accentColor ? <MediaHalo /> : null}
                <ViewTransition
                  default="none"
                  name={`project-media-${project.slug}`}
                  share={MEDIA_SHARE}
                >
                  <div className="relative aspect-video overflow-hidden rounded-card bg-surface">
                    {/* The card's cover morphs into this one, from a smaller copy:
                    the blurred preview fills the box until this copy lands. */}
                    {imageSrc ? (
                      <SafeImage
                        {...placeholderProps(project.coverImage)}
                        alt={imageAlt}
                        className={`h-full w-full object-contain${darkImageUrl ? ' dark:hidden' : ''}`}
                        fetchPriority="high"
                        height={900}
                        loading="eager"
                        sizes="(min-width: 1200px) 1160px, 100vw"
                        src={imageSrc}
                        width={1600}
                      />
                    ) : null}
                    {darkImageSrc ? (
                      <SafeImage
                        {...placeholderProps(project.coverImageDark)}
                        alt={imageAlt}
                        className="hidden h-full w-full object-contain dark:block"
                        height={900}
                        sizes="(min-width: 1200px) 1160px, 100vw"
                        src={darkImageSrc}
                        width={1600}
                      />
                    ) : null}
                  </div>
                </ViewTransition>
              </div>
            ) : null}

            <Divider />

            <Reveal>
              <RichText content={project.description} />
            </Reveal>

            {technologies.length > 0 ? (
              <Reveal>
                <ul
                  aria-label={`${project.title} ${dictionary.projects.technologiesAriaLabelSuffix}`}
                  className="mt-8 flex flex-wrap gap-2"
                >
                  {technologies.map((technology) => (
                    <TechChip
                      key={typeof technology === 'object' ? technology.id : technology}
                      technology={technology}
                      wrap
                    />
                  ))}
                </ul>
              </Reveal>
            ) : null}

            {gallery.length > 0 ? (
              <>
                <Divider />
                <Reveal>
                  <MediaGallery
                    ariaLabel={`${project.title} ${dictionary.projects.galleryAriaLabelSuffix}`}
                    images={gallery.map(({ doc, key }) => ({
                      id: key,
                      src: (isVideo(doc.mimeType) ? getMediaUrl(doc) : getImageSrc(doc)) ?? '',
                      poster: 'poster' in doc ? getPosterUrl(doc, 960) : null,
                      posterSize: getPosterSize(doc),
                      alt: doc.alt,
                      mimeType: doc.mimeType,
                      placeholder: 'placeholder' in doc ? doc.placeholder : null,
                      width: doc.width ?? undefined,
                      height: doc.height ?? undefined,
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
                    ariaLabel={dictionary.projects.adjacentNavAriaLabel}
                    imageFit="contain"
                    next={toAdjacentItem(next)}
                    nextLabel={dictionary.projects.nextProjectLabel}
                    previous={toAdjacentItem(previous)}
                    previousLabel={dictionary.projects.previousProjectLabel}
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
