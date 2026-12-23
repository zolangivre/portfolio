import { lexicalToPlainText, type LexicalContent } from './richText'

/**
 * Whether a timeline description folds, guessed before the browser can
 * measure it (TimelineDetails measures it once mounted, and that wins):
 * `none` never, `narrow` only below 720px, `all` at every width. The server
 * render folds what this says, so the page doesn't jump at hydration.
 */
export type TimelineFoldHint = 'all' | 'narrow' | 'none'

/**
 * Below this, the text fits a phone's ~350px column under the lowest fold
 * (TimelineDetails' MAX_FOLD_PX) plus its SLACK_PX: not folded here. The
 * measure may still fold it, under a short first paragraph.
 */
const NARROW_FOLD_CHARS = 300
/**
 * Above this, it runs past MAX_FOLD_PX + WIDE_SLACK_PX on a wide column too:
 * (140 + 240) px at 31px a line, and ~70 characters a line at --measure
 * (styles.css), paragraph ends included. Folded at every width.
 */
const WIDE_FOLD_CHARS = 850

export function timelineFoldHint(content: LexicalContent | null | undefined): TimelineFoldHint {
  const length = lexicalToPlainText(content).length

  if (length < NARROW_FOLD_CHARS) return 'none'

  return length > WIDE_FOLD_CHARS ? 'all' : 'narrow'
}
