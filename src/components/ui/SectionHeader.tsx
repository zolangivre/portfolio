import type { LexicalContent } from '@/lib/richText'

import { Reveal } from './Reveal'
import { RichText } from './RichText'

type SectionHeaderProps = {
  /** `h1` when the header opens its own page rather than a homepage section. */
  as?: 'h1' | 'h2'
  eyebrow?: string
  id?: string
  title: string
  description?: LexicalContent | null
  /**
   * `false` at the top of a page: the entrance is served at `opacity: 0`, so
   * the title would stay hidden until hydration.
   */
  reveal?: boolean
}

export function SectionHeader({
  as: Heading = 'h2',
  description,
  eyebrow,
  id,
  reveal = true,
  title,
}: SectionHeaderProps) {
  const header = (
    <div className="section-header">
      {eyebrow ? <p className="eyebrow">{eyebrow}</p> : null}
      <Heading id={id}>{title}</Heading>
      {description ? <RichText content={description} /> : null}
    </div>
  )

  return reveal ? <Reveal>{header}</Reveal> : header
}
