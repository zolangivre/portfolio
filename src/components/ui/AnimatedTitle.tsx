import { Entrance } from './Entrance'
import { TypedLetters } from './TypedLetters'

type AnimatedTitleProps = {
  title: string
}

/**
 * The title of a project or journal page, typed in like the homepage Hero's
 * name but on a plain `h1`: it keeps the ordinary h1 rule in styles.css rather
 * than Hero's special `#hero-title` display-font override.
 *
 * Keyed by the title: edited in the live preview, it's typed again.
 */
export function AnimatedTitle({ title }: AnimatedTitleProps) {
  return (
    <h1 aria-label={title}>
      <Entrance aria-hidden="true" as="span" className="typed-letters" key={title}>
        <TypedLetters text={title} />
      </Entrance>
    </h1>
  )
}
