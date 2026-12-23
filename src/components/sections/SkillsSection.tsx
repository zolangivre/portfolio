import { Container } from '@/components/ui/Container'
import type { Dictionary } from '@/lib/i18n/dictionary'
import type { SectionCopy } from '@/lib/sectionCopy'
import { groupSkills } from '@/lib/skillGroups'
import type { Skill } from '@/payload-types'

import { SkillCard } from '../cards/SkillCard'
import { Reveal } from '../ui/Reveal'
import { SectionHeader } from '../ui/SectionHeader'
import { Shelf } from '../ui/Shelf'
import { SkillChip } from '../ui/SkillChip'

type SkillsSectionProps = {
  content: SectionCopy
  dictionary: Dictionary
  skills: Skill[]
}

export function SkillsSection({ content, dictionary, skills }: SkillsSectionProps) {
  const { featured, groups } = groupSkills(skills)

  return (
    <section aria-labelledby="skills-title" className="content-section" id="skills">
      <Container>
        <SectionHeader
          description={content.description}
          eyebrow={content.eyebrow}
          id="skills-title"
          title={content.title}
        />

        {skills.length === 0 ? <p className="empty-state">{dictionary.skills.emptyState}</p> : null}

        {featured.length > 0 ? (
          <Reveal className="mb-8 last:mb-0">
            <h3 className="mb-4 text-fg">{dictionary.skills.featuredTitle}</h3>
            {/* No idle bobbing: tiles drifting on a 5s loop (0.2 Hz, the rate
                most likely to unsettle) pulled at the eye while reading. They
                still answer the pointer. */}
            <ul className="grid grid-cols-2 gap-3 min-[720px]:grid-cols-4">
              {featured.map((skill) => (
                // The tile fits its content to its own width (styles.css,
                // .skill-card): @container.
                <li className="@container block" key={skill.id}>
                  <SkillCard dictionary={dictionary} skill={skill} />
                </li>
              ))}
            </ul>
          </Reveal>
        ) : null}

        {groups.length > 0 ? (
          // One panel with a row per category from 720px; on phones, a row of
          // category cards to swipe through.
          <Shelf
            navLabel={dictionary.skills.shelfNavLabel}
            titles={groups.map(({ category }) => category?.name ?? dictionary.skills.eyebrow)}
          >
            <Reveal className="skill-groups shelf">
              {groups.map(({ category, skills: categorySkills }) => (
                <article className="skill-group" key={category?.id ?? 'uncategorized'}>
                  <h3 className="text-fg">{category?.name ?? dictionary.skills.eyebrow}</h3>
                  <ul className="flex flex-wrap gap-2">
                    {categorySkills.map((skill) => (
                      // `flex` so the inline-flex chip isn't laid out on a text
                      // line, which would make the li taller than the chip.
                      <li className="flex min-w-0 max-w-full" key={skill.id}>
                        <SkillChip dictionary={dictionary} skill={skill} />
                      </li>
                    ))}
                  </ul>
                </article>
              ))}
            </Reveal>
          </Shelf>
        ) : null}
      </Container>
    </section>
  )
}
