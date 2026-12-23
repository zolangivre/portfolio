import Link from 'next/link'

import type { SkillItem, SkillProject } from '@/lib/skillItems'

type SkillCaptionProps = {
  hint: string
  item: SkillItem | null
  /** A project picked instead of a skill, with the skills it uses. */
  project?: { skills: string[]; to: SkillProject } | null
  usedInLabel: string
}

/** Under a moving layout: what to do with it, then what was picked. */
export function SkillCaption({ hint, item, project = null, usedInLabel }: SkillCaptionProps) {
  return (
    <p aria-live="polite" className="skill-caption" data-picked={item !== null || project !== null}>
      {item ? (
        <>
          <strong className="font-semibold text-fg">{item.name}</strong>
          {item.projects.length > 0 ? (
            <>
              {` · ${usedInLabel} `}
              {item.projects.map(({ href, id, title }, index) => (
                <span key={id}>
                  {index > 0 ? ', ' : null}
                  <Link className="link-underline text-accent-ink" href={href}>
                    {title}
                  </Link>
                </span>
              ))}
            </>
          ) : (
            ` · ${item.category}`
          )}
        </>
      ) : project ? (
        <>
          <Link className="link-underline font-semibold text-accent-ink" href={project.to.href}>
            {project.to.title}
          </Link>
          {` · ${project.skills.join(', ')}`}
        </>
      ) : (
        hint
      )}
    </p>
  )
}
