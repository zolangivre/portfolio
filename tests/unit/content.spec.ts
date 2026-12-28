import { describe, expect, it } from 'vitest'

import { getAdjacentBySlug } from '@/lib/adjacent'
import { isValidHexColor } from '@/lib/color'
import { extractSectionKey, navItems, resolveNavHref, sectionPageHref } from '@/lib/nav'
import {
  lexicalToPlainText,
  readingMinutes,
  readingTimeLabel,
  textToLexicalParagraphs,
} from '@/lib/richText'
import { resolveSectionCopy } from '@/lib/sectionCopy'

describe('rich text', () => {
  it('turns each non-empty line into a paragraph', () => {
    const content = textToLexicalParagraphs('First line\n\n  Second line  \n\n\n')

    expect(content.root.children).toHaveLength(2)
    expect(lexicalToPlainText(content)).toBe('First line Second line')
  })

  it('separates headings and list items when flattening', () => {
    const content = {
      root: {
        children: [
          { children: [{ text: 'Title' }], type: 'heading', version: 1 },
          {
            children: [
              { children: [{ text: 'one' }], type: 'listitem' },
              { children: [{ text: 'two' }], type: 'listitem' },
            ],
            type: 'list',
            version: 1,
          },
        ],
        direction: null,
        format: '',
        indent: 0,
        type: 'root',
        version: 1,
      },
    } as Parameters<typeof lexicalToPlainText>[0]

    expect(lexicalToPlainText(content)).toBe('Title one two')
  })

  it('returns an empty string for missing content', () => {
    expect(lexicalToPlainText(null)).toBe('')
    expect(lexicalToPlainText(undefined)).toBe('')
  })

  it('estimates reading time at 200 words a minute, never under one', () => {
    expect(readingMinutes(textToLexicalParagraphs('Just a few words.'))).toBe(1)
    expect(readingMinutes(textToLexicalParagraphs(Array(1000).fill('mot').join(' ')))).toBe(5)
    expect(readingMinutes(null)).toBeNull()
  })

  it('only labels reads of two minutes or more', () => {
    const short = textToLexicalParagraphs('A short entry.')
    const long = textToLexicalParagraphs(Array(600).fill('mot').join(' '))

    expect(readingTimeLabel(short, '{minutes} min')).toBeNull()
    expect(readingTimeLabel(long, '{minutes} min')).toBe('3 min')
  })
})

describe('resolveSectionCopy', () => {
  const fallback = {
    description: 'Fallback description.',
    eyebrow: 'Fallback eyebrow',
    title: 'Fallback title',
  }

  it('prefers what the CMS provides', () => {
    const description = textToLexicalParagraphs('CMS description.')

    expect(
      resolveSectionCopy({ description, eyebrow: 'CMS eyebrow', title: 'CMS title' }, fallback),
    ).toEqual({
      description,
      eyebrow: 'CMS eyebrow',
      title: 'CMS title',
    })
  })

  it('falls back field by field, including on empty strings', () => {
    const copy = resolveSectionCopy({ eyebrow: '', title: 'CMS title' }, fallback)

    expect(copy.eyebrow).toBe('Fallback eyebrow')
    expect(copy.title).toBe('CMS title')
    expect(lexicalToPlainText(copy.description)).toBe('Fallback description.')
  })

  it('falls back entirely when the group is missing', () => {
    expect(resolveSectionCopy(null, fallback).title).toBe('Fallback title')
  })
})

describe('navigation hrefs', () => {
  it.each([
    ['#projects', '/fr#projects'],
    ['/fr/journal', '/fr/journal'],
    ['https://github.com/zolan', 'https://github.com/zolan'],
  ])('resolves %s to %s', (href, expected) => {
    expect(resolveNavHref('fr', href)).toBe(expected)
  })

  it.each([
    ['#projects', 'projects'],
    ['#Contact', 'contact'],
    ['#unknown', null],
    ['/fr/journal', null],
    ['https://example.com#about', null],
  ])('maps %s to section %s', (href, expected) => {
    expect(extractSectionKey(href)).toBe(expected)
  })
})

describe('sectionPageHref', () => {
  it.each([
    ['fr', '#projects', '/fr/projects'],
    ['en', '#projects', '/en/projects'],
    ['fr', '#Projects', '/fr/projects'],
    ['fr', '#journal', '/fr/journal'],
    ['en', '#journal', '/en/journal'],
  ] as const)('gives the %s page of %s', (locale, href, expected) => {
    expect(sectionPageHref(locale, href)).toBe(expected)
  })

  it.each(['#contact', '#unknown', 'projects', '/fr/projects', 'https://example.com#projects', ''])(
    'has none for %j',
    (href) => {
      expect(sectionPageHref('fr', href)).toBeNull()
    },
  )
})

describe('navItems', () => {
  const link = (href: string) => ({ href, id: href, label: href })
  const base = {
    hasJournalEntries: true,
    items: undefined,
    journalLabel: 'Journal',
    locale: 'fr',
    sections: null,
  } as const
  const hrefs = (items: string[], sections: object | null = null) =>
    navItems({ ...base, items: items.map(link), sections: sections as never }).map(
      (item) => item.href,
    )

  it('puts the journal right before the contact link, as on the home page', () => {
    expect(hrefs(['#projects', '#about', '#contact'])).toEqual([
      '#projects',
      '#about',
      '#journal',
      '#contact',
    ])
  })

  it('puts it last without a contact link, or with the contact section off', () => {
    expect(hrefs(['#projects'])).toEqual(['#projects', '#journal'])
    expect(hrefs(['#projects', '#contact'], { contact: false })).toEqual(['#projects', '#journal'])
  })

  it('leaves out the sections turned off, the journal included', () => {
    expect(hrefs(['#projects', '#contact'], { journal: false, projects: false })).toEqual([
      '#contact',
    ])
  })

  it('keeps a journal link written in the admin where it is, without a second one', () => {
    expect(hrefs(['#journal', '#projects', '#contact'])).toEqual([
      '#journal',
      '#projects',
      '#contact',
    ])
  })

  it('starts from nothing when the navigation failed to load', () => {
    expect(navItems(base)).toEqual([{ href: '#journal', label: 'Journal' }])
  })

  it('goes to the page while the home page has no entry to preview', () => {
    expect(navItems({ ...base, hasJournalEntries: false, items: [link('#contact')] })).toEqual([
      { href: '/fr/journal', label: 'Journal' },
      link('#contact'),
    ])
  })
})

describe('getAdjacentBySlug', () => {
  const items = [{ slug: 'a' }, { slug: 'b' }, { slug: 'c' }]

  it.each([
    ['a', null, 'b'],
    ['b', 'a', 'c'],
    ['c', 'b', null],
    ['missing', null, null],
  ])('around %s: previous %s, next %s', (slug, previous, next) => {
    const result = getAdjacentBySlug(items, slug)

    expect(result.previous?.slug ?? null).toBe(previous)
    expect(result.next?.slug ?? null).toBe(next)
  })
})

describe('isValidHexColor', () => {
  it.each(['#fff', '#FFFF', '#a1b2c3', '#a1b2c3d4'])('accepts %s', (value) => {
    expect(isValidHexColor(value)).toBe(true)
  })

  it.each(['fff', '#ff', '#abcde', '#ggg', 'red', '', null, undefined])('rejects %j', (value) => {
    expect(isValidHexColor(value)).toBe(false)
  })
})
