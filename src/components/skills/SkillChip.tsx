import { pillClassName } from '@/components/ui/Pill'
import { SafeImage } from '@/components/ui/SafeImage'
import type { Dictionary } from '@/lib/i18n/dictionary'
import { getImageSrc } from '@/lib/media'
import type { Skill } from '@/payload-types'

type SkillChipProps = {
  dictionary: Dictionary
  skill: Skill
}

const CHIP_CLASSNAME = pillClassName({ className: 'max-w-full' })
// `relative` holds the sr-only mention, which is absolutely positioned: without
// it, a chip further along the phone shelf would widen the page.
const LINK_CHIP_CLASSNAME = pillClassName({ className: 'relative max-w-full', interactive: true })

/** A skill that isn't featured: its logo and name. A link if it has a URL. */
export function SkillChip({ dictionary, skill }: SkillChipProps) {
  const logoUrl = getImageSrc(skill.logo)

  const content = (
    <>
      {logoUrl ? (
        <SafeImage
          alt=""
          className={`h-3.5 w-3.5 shrink-0 object-contain${skill.invertLogoInDarkMode ? ' dark:invert' : ''}`}
          height={14}
          src={logoUrl}
          width={14}
        />
      ) : null}
      {/* Wraps rather than cuts: nowhere else on the site shows the full name. */}
      <span className="min-w-0 whitespace-normal wrap-anywhere">{skill.name}</span>
    </>
  )

  if (skill.url) {
    return (
      <a className={LINK_CHIP_CLASSNAME} href={skill.url} rel="noopener noreferrer" target="_blank">
        {content}
        <span className="sr-only"> {dictionary.skills.visitAriaLabelSuffix}</span>
      </a>
    )
  }

  return <span className={CHIP_CLASSNAME}>{content}</span>
}
