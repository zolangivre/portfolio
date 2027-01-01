import { describe, expect, it } from 'vitest'

import { prefersMarkdown } from '@/lib/markdown/accept'

/**
 * Plan 043: Markdown is served when `text/markdown` is listed with q > 0 and a
 * q at least that of `text/html` (not listed = not asked for).
 */

describe('prefersMarkdown', () => {
  it.each([
    'text/markdown',
    'text/markdown, text/html',
    'text/html, text/markdown',
    'text/markdown, */*',
    'text/markdown, text/plain;q=0.9, */*;q=0.8',
    'text/markdown;q=0.5',
    'text/markdown;q=0.9, text/html;q=0.8',
    'text/html;q=0.8, text/markdown;q=0.8',
    'text/markdown, text/html;q=0.9, application/xml;q=0.8',
    'text/html;q=0, text/markdown;q=0.1',
    'TEXT/Markdown',
    '  text/markdown ; q=0.9 ,text/html;q=0.5  ',
    'text/markdown;Q=0.9,TEXT/HTML;q=0.5',
    'text/markdown; charset=utf-8',
    'text/markdown; charset=utf-8; q=0.9, text/html; q=0.8',
  ])('is true for %j', (accept) => {
    expect(prefersMarkdown(accept)).toBe(true)
  })

  it.each([
    'text/html',
    // What a browser sends.
    'text/html,application/xhtml+xml,application/xml;q=0.9,image/avif,image/webp,*/*;q=0.8',
    '*/*',
    'text/*',
    'application/json',
    'text/markdown;q=0',
    'text/markdown;q=0.0, */*',
    'text/markdown; q=0, text/html; q=0',
    'text/markdown;q=0.5, text/html',
    'text/html, text/markdown;q=0.9',
    'text/html;q=0.9, text/markdown;q=0.8',
    'text/markdownx',
    '',
    '   ',
  ])('is false for %j', (accept) => {
    expect(prefersMarkdown(accept)).toBe(false)
  })

  it('is false without the header', () => {
    expect(prefersMarkdown(null)).toBe(false)
    expect(prefersMarkdown(undefined)).toBe(false)
  })
})
