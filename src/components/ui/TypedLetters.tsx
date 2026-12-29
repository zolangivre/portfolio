import type { CSSProperties } from 'react'

const graphemes = new Intl.Segmenter(undefined, { granularity: 'grapheme' })

/**
 * A title typing itself in: its characters, as a reader would count them (an
 * accent or an emoji made of several code points is typed in one go). They
 * are all there from the start and each holds its place, so nothing moves and
 * no line breaks elsewhere while it types.
 *
 * CSS only (`.typed-letter` in styles.css), inside a `.typed-letters`: it
 * starts with the first paint. Keep it in server components, where the
 * browser never needs `Intl.Segmenter`.
 */
export function TypedLetters({ text }: { text: string }) {
  return Array.from(graphemes.segment(text), ({ segment }, index) => (
    <span className="typed-letter" key={index} style={{ '--letter': index } as CSSProperties}>
      {segment}
    </span>
  ))
}
