import type { Metadata } from 'next'
import { notFound } from 'next/navigation'

import { ProjectCard } from '@/components/cards/ProjectCard'
import { ProjectsGrid } from '@/components/sections/ProjectsGrid'
import { BackLink } from '@/components/ui/BackLink'
import { Container } from '@/components/ui/Container'
import { PageTransition } from '@/components/ui/PageTransition'
import { ReadingProgress } from '@/components/ui/ReadingProgress'
import { SectionHeader } from '@/components/ui/SectionHeader'
import { categoriesInUse, resolveCategory } from '@/lib/categories'
import { getDictionary } from '@/lib/i18n/dictionary'
import { defaultLocale, locales, type Locale } from '@/lib/locale'
import { featuredFirst } from '@/lib/projectOrder'
import {
  getAllProjects,
  getGlobalSettings,
  getSectionsContent,
  getSectionsVisibility,
} from '@/lib/queries'
import { textToLexicalParagraphs } from '@/lib/richText'
import { resolveProjectsPageCopy } from '@/lib/sectionCopy'
import { pageMetadata } from '@/lib/seo'

// Safety net only — see the note in the locale layout. Freshness comes from
// the tag-based revalidation in Payload's afterChange hooks.
export const revalidate = 86400

type PageParams = { locale: string }

function resolveLocale(locale: string): Locale {
  return locales.includes(locale as Locale) ? (locale as Locale) : defaultLocale
}

export async function generateMetadata({
  params,
}: {
  params: Promise<PageParams>
}): Promise<Metadata> {
  const locale = resolveLocale((await params).locale)
  const [sectionsContent, settings] = await Promise.all([
    getSectionsContent(locale),
    getGlobalSettings(locale),
  ])
  const content = resolveProjectsPageCopy(
    sectionsContent?.projectsPage,
    getDictionary(locale).projects,
  )

  return pageMetadata({
    description: content.description,
    locale,
    path: '/projects',
    siteName: settings?.name,
    title: content.title,
    type: 'website',
  })
}

/** Every published project. The homepage only shows the featured ones. */
export default async function ProjectsPage({ params }: { params: Promise<PageParams> }) {
  const locale = resolveLocale((await params).locale)
  const dictionary = getDictionary(locale)
  const sections = await getSectionsVisibility(locale)

  if (sections?.projects === false) {
    notFound()
  }

  const [projects, sectionsContent] = await Promise.all([
    getAllProjects(locale),
    getSectionsContent(locale),
  ])
  const content = resolveProjectsPageCopy(sectionsContent?.projectsPage, dictionary.projects)
  const { allCategoriesLabel, emptyState, filterAriaLabel } = dictionary.projects

  return (
    <>
      <ReadingProgress />
      <PageTransition>
        <section aria-labelledby="projects-title" className="content-section">
          <Container>
            <BackLink home={{ href: `/${locale}#projects`, label: dictionary.nav.backHomeLabel }} />
            <div className="mt-6">
              <SectionHeader
                as="h1"
                description={textToLexicalParagraphs(content.description)}
                eyebrow={content.eyebrow}
                id="projects-title"
                reveal={false}
                title={content.title}
              />
            </div>
            <ProjectsGrid
              categories={categoriesInUse(projects)}
              items={featuredFirst(projects).map((project) => ({
                card: <ProjectCard dictionary={dictionary} locale={locale} project={project} />,
                categoryId: resolveCategory(project)?.id ?? null,
                id: project.id,
              }))}
              labels={{ allCategoriesLabel, emptyState, filterAriaLabel }}
            />
          </Container>
        </section>
      </PageTransition>
    </>
  )
}
