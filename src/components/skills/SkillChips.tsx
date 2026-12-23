import { Reveal } from '@/components/ui/Reveal'
import { Shelf } from '@/components/ui/Shelf'
import type { Dictionary } from '@/lib/i18n/dictionary'
import type { SkillGroup } from '@/lib/skillGroups'

import { SkillChip } from './SkillChip'

type SkillChipsProps = {
  dictionary: Dictionary
  groups: SkillGroup[]
}

/**
 * The skills that aren't featured: one panel with a row per category from
 * 720px; on phones, a row of category cards to swipe through.
 */
export function SkillChips({ dictionary, groups }: SkillChipsProps) {
  return (
    <Shelf
      navLabel={dictionary.skills.shelfNavLabel}
      titles={groups.map(({ category }) => category?.name ?? dictionary.skills.eyebrow)}
    >
      <Reveal className="skill-rows shelf">
        {groups.map(({ category, skills }) => (
          <article className="skill-row" key={category?.id ?? 'uncategorized'}>
            <h3 className="text-fg">{category?.name ?? dictionary.skills.eyebrow}</h3>
            <ul className="flex flex-wrap gap-2">
              {skills.map((skill) => (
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
  )
}
