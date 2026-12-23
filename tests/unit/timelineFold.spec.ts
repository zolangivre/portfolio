import { describe, expect, it } from 'vitest'

import { textToLexicalParagraphs } from '@/lib/richText'
import { timelineFoldHint } from '@/lib/timelineFold'

/**
 * The server render of a timeline description guesses whether it will fold
 * from its plain-text length (plan 015): under 300 characters never,
 * 300 to 850 below 720px only, above 850 everywhere (plan 025: the text is
 * capped at --measure, so a wide line holds ~70 characters).
 */
const ofLength = (length: number) => textToLexicalParagraphs('a'.repeat(length))

describe('timelineFoldHint', () => {
  it.each([
    [299, 'none'],
    [300, 'narrow'],
    [850, 'narrow'],
    [851, 'all'],
  ] as const)('gives %i characters the hint %s', (length, hint) => {
    expect(timelineFoldHint(ofLength(length))).toBe(hint)
  })

  it('counts the plain text, not the paragraphs', () => {
    const twoParagraphs = textToLexicalParagraphs(`${'a'.repeat(150)}\n${'b'.repeat(150)}`)

    expect(timelineFoldHint(twoParagraphs)).toBe('narrow')
  })

  it('is none for empty, missing or null content', () => {
    expect(timelineFoldHint(null)).toBe('none')
    expect(timelineFoldHint(undefined)).toBe('none')
    expect(timelineFoldHint(textToLexicalParagraphs(''))).toBe('none')
  })
})
