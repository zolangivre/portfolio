import { SafeImage } from '@/components/ui/SafeImage'
import { getImageSrc } from '@/lib/media'
import type { Dictionary } from '@/lib/i18n/dictionary'
import type { Skill } from '@/payload-types'

type SkillCardProps = {
  dictionary: Dictionary
  /** For the featured skills: a larger logo, in a tile that can get narrow. */
  large?: boolean
  skill: Skill
}

export function SkillCard({ dictionary, large = false, skill }: SkillCardProps) {
  const logoUrl = getImageSrc(skill.logo)
  const logoSize = large ? 32 : 24

  // Large: the icon goes above the name in a tile too narrow for both (a small
  // phone, or a large text size), so that "PostgreSQL" isn't broken mid-word,
  // and the arrow, which only shows on hover, takes no room there.
  const content = (
    <div className="flex items-center justify-between gap-2">
      <div
        className={
          large
            ? 'flex min-w-0 flex-col items-start gap-2 @min-[9rem]:flex-row @min-[9rem]:items-center @min-[9rem]:gap-2.5'
            : 'flex min-w-0 items-center gap-2.5'
        }
      >
        {logoUrl ? (
          <SafeImage
            alt=""
            className={`skill-card-icon ${large ? 'h-8 w-8' : 'h-6 w-6'} shrink-0 object-contain${skill.invertLogoInDarkMode ? ' dark:invert' : ''}`}
            height={logoSize}
            src={logoUrl}
            width={logoSize}
          />
        ) : null}
        <span className="min-w-0 font-medium text-fg wrap-break-word">{skill.name}</span>
      </div>

      {skill.url ? (
        <span
          aria-hidden="true"
          className={`skill-card-link-icon shrink-0${large ? ' hidden @min-[13rem]:block' : ''}`}
        >
          <svg
            fill="none"
            height="14"
            stroke="currentColor"
            strokeLinecap="round"
            strokeLinejoin="round"
            strokeWidth="2"
            viewBox="0 0 24 24"
            width="14"
          >
            <path d="M7 17 17 7" />
            <path d="M7 7h10v10" />
          </svg>
        </span>
      ) : null}
    </div>
  )

  if (skill.url) {
    return (
      <a className="skill-card" href={skill.url} rel="noopener noreferrer" target="_blank">
        {content}
        <span className="sr-only"> {dictionary.skills.visitAriaLabelSuffix}</span>
      </a>
    )
  }

  return <div className="skill-card">{content}</div>
}
