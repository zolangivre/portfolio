import { describe, expect, it } from 'vitest'

import { richTextToMarkdown } from '@/lib/markdown/richText'
import type { LexicalContent } from '@/lib/richText'

/** Plan 043: Lexical → Markdown, with headings shifted under their section. */

const doc = (...children: object[]) =>
  ({
    root: { type: 'root', children, direction: 'ltr', format: '', indent: 0, version: 1 },
  }) as unknown as LexicalContent

// Lexical's text format is a bit field.
const BOLD = 1
const ITALIC = 2
const CODE = 16

const text = (value: string, format = 0) => ({ type: 'text', text: value, format, version: 1 })
const block = (type: string, children: object[], extra: object = {}) => ({
  type,
  children,
  version: 1,
  ...extra,
})
const paragraph = (...children: object[]) => block('paragraph', children)
const heading = (tag: string, value: string) => block('heading', [text(value)], { tag })
const link = (url: string, label: string, type = 'link') =>
  block(type, [text(label)], { fields: { linkType: 'custom', url } })
const item = (...children: object[]) => block('listitem', children)
const list = (listType: 'bullet' | 'number', ...items: object[]) =>
  block('list', items, { listType, tag: listType === 'number' ? 'ol' : 'ul' })

const markdown = (content: LexicalContent, level?: number) =>
  richTextToMarkdown(content, level).trim()

describe('richTextToMarkdown', () => {
  it('gives nothing for missing or empty content', () => {
    expect(richTextToMarkdown(null)).toBe('')
    expect(richTextToMarkdown(undefined)).toBe('')
    expect(richTextToMarkdown(doc()).trim()).toBe('')
  })

  it('separates paragraphs with a blank line', () => {
    expect(markdown(doc(paragraph(text('Un.')), paragraph(text('Deux.'))))).toBe('Un.\n\nDeux.')
  })

  it('keeps the runs of one paragraph together', () => {
    expect(markdown(doc(paragraph(text('Un '), text('mot', BOLD), text(' gras.'))))).toBe(
      'Un **mot** gras.',
    )
  })

  it('marks italic text', () => {
    expect(markdown(doc(paragraph(text('penché', ITALIC))))).toMatch(/^([*_])penché\1$/)
  })

  it('marks inline code', () => {
    expect(markdown(doc(paragraph(text('pnpm dev', CODE))))).toBe('`pnpm dev`')
  })

  it.each(['link', 'autolink'])('writes a %s with its address', (type) => {
    expect(
      markdown(doc(paragraph(text('Voir '), link('https://example.com/a', 'ici', type)))),
    ).toBe('Voir [ici](https://example.com/a)')
  })

  it.each(['h1', 'h2', 'h3'])('puts a %s no higher than level 3 by default', (tag) => {
    expect(markdown(doc(heading(tag, 'Titre')))).toMatch(/^#{3,6} Titre$/)
  })

  it('writes a top heading at the level it is given', () => {
    expect(markdown(doc(heading('h1', 'Titre')), 4)).toBe('#### Titre')
  })

  it('never goes deeper than level 6', () => {
    expect(markdown(doc(heading('h6', 'Titre')), 4)).toBe('###### Titre')
  })

  it('writes bulleted and numbered lists', () => {
    expect(markdown(doc(list('bullet', item(text('un')), item(text('deux')))))).toMatch(
      /^[-*] un\n[-*] deux$/,
    )
    expect(markdown(doc(list('number', item(text('un')), item(text('deux')))))).toMatch(
      /^1\. un\n2\. deux$/,
    )
  })

  // Lexical nests a list inside a list item of its own.
  it('indents a nested list under its parent item', () => {
    const content = doc(
      list(
        'bullet',
        item(text('parent')),
        item(list('bullet', item(text('enfant')))),
        item(text('suivant')),
      ),
    )

    expect(markdown(content)).toMatch(/^[-*] parent\n {2,4}[-*] enfant\n[-*] suivant$/)
  })

  it('writes a quote', () => {
    expect(markdown(doc(block('quote', [text('Une phrase.')])))).toBe('> Une phrase.')
  })

  it('keeps blocks apart', () => {
    const content = doc(
      heading('h3', 'Titre'),
      paragraph(text('Texte.')),
      list('bullet', item(text('un'))),
    )

    expect(markdown(content)).toMatch(/^### Titre\n\nTexte\.\n\n[-*] un$/)
  })

  it('moves the headings of a text down together', () => {
    expect(markdown(doc(heading('h2', 'Un'), heading('h3', 'Deux')), 4)).toBe(
      '#### Un\n\n##### Deux',
    )
  })

  it('leaves the spaces around a formatted word outside its markers', () => {
    expect(markdown(doc(paragraph(text('Un'), text(' mot ', BOLD), text('gras'))))).toBe(
      'Un **mot** gras',
    )
  })

  it('combines formats, and closes them in reverse', () => {
    expect(markdown(doc(paragraph(text('mot', BOLD | ITALIC))))).toBe('***mot***')
    expect(markdown(doc(paragraph(text('mot', BOLD | 4))))).toBe('~~**mot**~~')
  })

  it('fences code that holds a backtick', () => {
    expect(markdown(doc(paragraph(text('a`b', CODE))))).toBe('`` a`b ``')
  })

  it('escapes what would read as formatting, a list or a heading', () => {
    expect(markdown(doc(paragraph(text('a*b_c<d'))))).toBe('a\\*b\\_c\\<d')
    expect(markdown(doc(paragraph(text('- pas une liste'))))).toBe('\\- pas une liste')
    expect(markdown(doc(paragraph(text('2. pas une liste'))))).toBe('2\\. pas une liste')
    expect(markdown(doc(paragraph(text('# pas un titre'))))).toBe('\\# pas un titre')
    expect(markdown(doc(paragraph(text('2026 fut bien'))))).toBe('2026 fut bien')
    expect(markdown(doc(paragraph(text('>50 % de trafic'))))).toBe('\\>50 % de trafic')
  })

  it('keeps the words of a link that has no address', () => {
    const internal = block('link', [text('le projet')], { fields: { linkType: 'internal' } })

    expect(markdown(doc(paragraph(text('Voir '), internal)))).toBe('Voir le projet')
  })

  it('encodes what would end a link early', () => {
    expect(markdown(doc(paragraph(link('https://example.com/a_(b) c', 'ici'))))).toBe(
      '[ici](https://example.com/a_%28b%29%20c)',
    )
  })

  it('keeps line breaks, in a paragraph and in a list item', () => {
    const lines = [text('un'), { type: 'linebreak', version: 1 }, text('deux')]

    expect(markdown(doc(paragraph(...lines)))).toBe('un\\\ndeux')
    expect(markdown(doc(list('bullet', item(...lines))))).toBe('- un\\\n  deux')
  })

  it('writes a checklist and a rule', () => {
    const checklist = block(
      'list',
      [
        { ...item(text('fait')), checked: true },
        { ...item(text('à faire')), checked: false },
      ],
      { listType: 'check', tag: 'ul' },
    )

    expect(markdown(doc(checklist, { type: 'horizontalrule', version: 1 }))).toBe(
      '- [x] fait\n- [ ] à faire\n\n---',
    )
  })

  it('leaves out an upload, and the blank lines of the editor', () => {
    expect(
      markdown(
        doc(paragraph(text('Un.')), { type: 'upload', version: 1 }, paragraph(), heading('h2', '')),
      ),
    ).toBe('Un.')
  })
})
