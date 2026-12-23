import { SkillCard } from '@/components/cards/SkillCard'
import { RevealGroup } from '@/components/ui/RevealGroup'
import { Shelf } from '@/components/ui/Shelf'
import type { Dictionary } from '@/lib/i18n/dictionary'
import type { SkillGroup } from '@/lib/skillGroups'

type SkillsClassicProps = {
  dictionary: Dictionary
  groups: SkillGroup[]
}

/** The default layout: a card per category, a tile per skill, all alike. */
export function SkillsClassic({ dictionary, groups }: SkillsClassicProps) {
  return (
    // A grid from 720px; on phones, a row of categories to swipe through.
    <Shelf
      navLabel={dictionary.skills.shelfNavLabel}
      titles={groups.map(({ category }) => category?.name ?? dictionary.skills.eyebrow)}
    >
      <RevealGroup amount={0.01} className="skills-grid shelf">
        {groups.map(({ category, skills }) => (
          <article className="skill-group @container" key={category?.id ?? 'uncategorized'}>
            <h3 className="text-fg">{category?.name ?? dictionary.skills.eyebrow}</h3>
            {/* Two tiles to a row only where the longest names
                ("TailwindCSS", "PostgreSQL") fit beside their icon and
                the link arrow without breaking mid-word: 24rem of
                card. A phone, a tablet's half-width card or a large
                text size gets one. Measured on the card, so it holds
                in the phone shelf and the desktop grid alike. */}
            <ul className="mt-4 grid grid-cols-1 gap-3 @min-[24rem]:grid-cols-2">
              {skills.map((skill) => (
                <li className="block" key={skill.id}>
                  <SkillCard dictionary={dictionary} skill={skill} />
                </li>
              ))}
            </ul>
          </article>
        ))}
      </RevealGroup>
    </Shelf>
  )
}
