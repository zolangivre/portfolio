import { Container } from '@/components/ui/Container'
import { Reveal } from '@/components/ui/Reveal'
import { SectionHeader } from '@/components/ui/SectionHeader'
import type { Dictionary } from '@/lib/i18n/dictionary'
import type { Locale } from '@/lib/locale'
import type { SectionCopy } from '@/lib/sectionCopy'
import { groupByCategory, groupSkills } from '@/lib/skillGroups'
import { toSkillItems } from '@/lib/skillItems'
import type { Project, SectionsContent, Skill } from '@/payload-types'

import { SkillChips } from '../skills/SkillChips'
import { SkillConstellation } from '../skills/SkillConstellation'
import { SkillDeck } from '../skills/SkillDeck'
import { SkillsClassic } from '../skills/SkillsClassic'
import { SkillTatami } from '../skills/SkillTatami'
import { SkillTiles } from '../skills/SkillTiles'

export type SkillsLayout = NonNullable<NonNullable<SectionsContent['skills']>['layout']>

type SkillsSectionProps = {
  content: SectionCopy
  dictionary: Dictionary
  layout?: SkillsLayout | null
  locale: Locale
  /** What the moving layouts link the skills to. */
  projects: Project[]
  skills: Skill[]
}

export function SkillsSection({
  content,
  dictionary,
  layout,
  locale,
  projects,
  skills,
}: SkillsSectionProps) {
  return (
    <section aria-labelledby="skills-title" className="content-section" id="skills">
      <Container>
        <SectionHeader
          description={content.description}
          eyebrow={content.eyebrow}
          id="skills-title"
          title={content.title}
        />

        {skills.length === 0 ? (
          <p className="empty-state">{dictionary.skills.emptyState}</p>
        ) : !layout || layout === 'classic' ? (
          <SkillsClassic dictionary={dictionary} groups={groupByCategory(skills)} />
        ) : (
          <FeaturedSkills
            dictionary={dictionary}
            layout={layout}
            locale={locale}
            projects={projects}
            skills={skills}
          />
        )}
      </Container>
    </section>
  )
}

/**
 * Every layout but the default one: the featured skills in the spotlight, then
 * the others as chips. The chips stay whatever moves above them, so that the
 * whole list can be read at a glance.
 */
function FeaturedSkills({
  dictionary,
  layout,
  locale,
  projects,
  skills,
}: Omit<SkillsSectionProps, 'content' | 'layout'> & { layout: SkillsLayout }) {
  const { featured, groups } = groupSkills(skills)
  const items = toSkillItems(skills, projects, {
    fallbackCategory: dictionary.skills.eyebrow,
    locale,
  })
  // Only what each one shows: these labels go to the browser.
  const {
    allCategoriesLabel,
    cardsHint,
    constellationHint,
    featuredTitle,
    filterAriaLabel,
    nextCardLabel,
    previousCardLabel,
    projectsLabel,
    tatamiHint,
    usedInLabel,
  } = dictionary.skills
  const moving =
    layout === 'tatami' ? (
      <SkillTatami
        items={items}
        labels={{ allCategoriesLabel, filterAriaLabel, tatamiHint, usedInLabel }}
      />
    ) : layout === 'cards' && featured.length > 0 ? (
      <SkillDeck
        items={items.filter((item) => item.featured)}
        labels={{ cardsHint, nextCardLabel, previousCardLabel, usedInLabel }}
      />
    ) : null
  const tiles =
    featured.length > 0 ? (
      <>
        <h3 className="mb-4 text-fg">{featuredTitle}</h3>
        <SkillTiles dictionary={dictionary} skills={featured} />
      </>
    ) : null

  return (
    <>
      {layout === 'constellation' ? (
        <Reveal className="mb-8">
          <SkillConstellation
            items={items}
            labels={{ constellationHint, projectsLabel, usedInLabel }}
          />
        </Reveal>
      ) : moving || tiles ? (
        <Reveal className="mb-8 last:mb-0">
          {moving}
          {/* In place of a moving layout under reduced motion (styles.css). */}
          {moving ? <div className="skills-still">{tiles}</div> : tiles}
        </Reveal>
      ) : null}
      {groups.length > 0 ? <SkillChips dictionary={dictionary} groups={groups} /> : null}
    </>
  )
}
