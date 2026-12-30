import Link from 'next/link'

import { buttonClassName } from '@/components/ui/Button'
import { Container } from '@/components/ui/Container'
import type { Dictionary } from '@/lib/i18n/dictionary'
import type { Locale } from '@/lib/locale'
import { SECTION_FORWARD } from '@/lib/motion/pageTransitions'
import type { SectionCopy } from '@/lib/sectionCopy'
import type { Project, SectionsContent } from '@/payload-types'

import { ProjectCard } from '../cards/ProjectCard'
import { Shelf } from '../ui/Shelf'
import { LinkPending } from '../ui/LinkPending'
import { RevealGroup } from '../ui/RevealGroup'
import { SectionHeader } from '../ui/SectionHeader'

/** One row of the grid on a desktop. */
const FALLBACK_COUNT = 3

type ProjectsLayout = NonNullable<NonNullable<SectionsContent['projects']>['layout']>

type ProjectsSectionProps = {
  content: SectionCopy
  dictionary: Dictionary
  /** Unset, the large cards. */
  layout?: ProjectsLayout | null
  locale: Locale
  projects: Project[]
}

/** The featured projects on the homepage, and the way to all of them. */
export function ProjectsSection({
  content,
  dictionary,
  layout,
  locale,
  projects,
}: ProjectsSectionProps) {
  const featured = projects.filter((project) => project.featured)
  // Nothing featured: the first of the admin order, as the journal preview does.
  const shown = featured.length > 0 ? featured : projects.slice(0, FALLBACK_COUNT)
  const large = featured.length > 0 && layout !== 'grid'

  return (
    <section aria-labelledby="projects-title" className="content-section" id="projects">
      <Container>
        <SectionHeader
          description={content.description}
          eyebrow={content.eyebrow}
          id="projects-title"
          title={content.title}
        />

        {shown.length > 0 ? (
          <>
            {/* From 720px the large cards sit one under the other, each across
                the section; the others form a grid. Below that, both are a
                row of cards to swipe. */}
            <Shelf
              navLabel={dictionary.projects.shelfNavLabel}
              titles={shown.map((project) => project.title)}
            >
              {/* amount 0.01: on the phone shelf only a sliver of the next
                  card peeks in, and it has to be visible — it's what says
                  the row goes on. */}
              {large ? (
                <RevealGroup amount={0.01} className="project-featured shelf" scale={0.98}>
                  {shown.map((project, index) => (
                    <ProjectCard
                      dictionary={dictionary}
                      featured
                      key={project.id}
                      locale={locale}
                      mediaRight={index % 2 === 1}
                      project={project}
                    />
                  ))}
                </RevealGroup>
              ) : (
                <RevealGroup amount={0.01} className="project-grid shelf" scale={0.96}>
                  {shown.map((project) => (
                    // No badge: with featured projects, every card would have it.
                    <ProjectCard
                      badge={false}
                      dictionary={dictionary}
                      key={project.id}
                      locale={locale}
                      project={project}
                    />
                  ))}
                </RevealGroup>
              )}
            </Shelf>

            <Link
              className={buttonClassName('secondary', 'mt-8')}
              href={`/${locale}/projects`}
              transitionTypes={SECTION_FORWARD}
            >
              {dictionary.projects.viewAllLabel}
              <LinkPending />
            </Link>
          </>
        ) : (
          <p className="empty-state">{dictionary.projects.emptyState}</p>
        )}
      </Container>
    </section>
  )
}
