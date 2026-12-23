import { SkillCard } from '@/components/cards/SkillCard'
import type { Dictionary } from '@/lib/i18n/dictionary'
import type { Skill } from '@/payload-types'

type SkillTilesProps = {
  dictionary: Dictionary
  skills: Skill[]
}

/** The featured skills, as large tiles. */
export function SkillTiles({ dictionary, skills }: SkillTilesProps) {
  return (
    // No idle bobbing: tiles drifting on a 5s loop (0.2 Hz, the rate most
    // likely to unsettle) pulled at the eye while reading. They still answer
    // the pointer.
    <ul className="skill-tiles grid grid-cols-2 gap-3 min-[720px]:grid-cols-4">
      {skills.map((skill) => (
        // The tile fits its content to its own width (styles.css,
        // .skill-tiles): @container.
        <li className="@container block" key={skill.id}>
          <SkillCard dictionary={dictionary} large skill={skill} />
        </li>
      ))}
    </ul>
  )
}
