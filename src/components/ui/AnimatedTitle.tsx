'use client'

import { useTypewriter } from '@/hooks/useTypewriter'

type AnimatedTitleProps = {
  title: string
}

/**
 * The same entrance as the homepage Hero's name (character-by-character
 * typewriter + blinking cursor), run by src/hooks/useTypewriter.ts on a plain `h1`
 * — no `id`/class beyond what the caller already had, so it keeps inheriting
 * the ordinary h1 rule in styles.css rather than Hero's special
 * `#hero-title` display-font override. Used by project/journal detail pages,
 * which already wrap this in their own `<Reveal>` for the section entrance.
 *
 * The whole title is always there: what isn't typed yet is transparent
 * (`.animated-title-untyped`), so the h1 keeps its final height and line
 * breaks while it types, and nothing below moves. The cursor hangs off a
 * real letter (the next one to type, then the last one), drawn out of the
 * flow: spans split no word and add no place to break a line.
 */
export function AnimatedTitle({ title }: AnimatedTitleProps) {
  const typedLength = useTypewriter(title)
  const done = typedLength >= title.length

  return (
    <h1 aria-label={title}>
      <span aria-hidden="true">
        {done ? (
          <>
            {title.slice(0, -1)}
            <span className="animated-title-caret is-end">{title.slice(-1)}</span>
          </>
        ) : (
          <>
            {title.slice(0, typedLength)}
            <span className="animated-title-untyped">
              <span className="animated-title-caret">{title[typedLength]}</span>
              {title.slice(typedLength + 1)}
            </span>
          </>
        )}
      </span>
    </h1>
  )
}
