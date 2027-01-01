import type { LexicalContent } from '@/lib/richText'

import { escapeBlockStart, escapeMarkdown, joinBlocks, joinLines, markdownLink } from './text'

type LexicalNode = {
  checked?: boolean
  children?: LexicalNode[]
  fields?: { url?: string | null }
  format?: number | string
  listType?: string
  start?: number
  tag?: string
  text?: string
  type?: string
}

// Lexical stores a text's formats as a bit field.
const BOLD = 1
const ITALIC = 2
const STRIKETHROUGH = 4
const CODE = 16

const MAX_HEADING_LEVEL = 6

function textToMarkdown(text: string, format: number): string {
  // Markdown only reads a marker that touches its word: the spaces around a
  // bold word, often selected with it, stay outside.
  const [, before = '', words = '', after = ''] = text.match(/^(\s*)([\s\S]*?)(\s*)$/) ?? []

  if (!words) return text

  if (format & CODE) {
    const fence = words.includes('`') ? '``' : '`'
    const padding = words.includes('`') ? ' ' : ''

    return `${before}${fence}${padding}${words}${padding}${fence}${after}`
  }

  const marker = [
    format & STRIKETHROUGH ? '~~' : '',
    format & BOLD ? '**' : '',
    format & ITALIC ? '*' : '',
  ].join('')

  return `${before}${marker}${escapeMarkdown(words)}${[...marker].reverse().join('')}${after}`
}

function inlineToMarkdown(nodes: LexicalNode[] = []): string {
  return nodes
    .map((node) => {
      if (typeof node.text === 'string') {
        return textToMarkdown(node.text, typeof node.format === 'number' ? node.format : 0)
      }

      if (node.type === 'linebreak') return '\\\n'

      const label = inlineToMarkdown(node.children)
      // A link to a document of the CMS has no address here: its words stay.
      const url = node.fields?.url

      return label.trim() && url && (node.type === 'link' || node.type === 'autolink')
        ? markdownLink(label, url)
        : label
    })
    .join('')
}

const indent = (text: string, width: number) => text.replace(/\n(?=.)/g, `\n${' '.repeat(width)}`)

function listToMarkdown(list: LexicalNode): string {
  let number = list.start ?? 1
  // Where the text of the last item starts: a nested list lines up with it.
  let width = 2

  return joinLines(
    (list.children ?? []).map((item) => {
      const children = item.children ?? []
      const nested = children.filter((child) => child.type === 'list')
      const text = inlineToMarkdown(children.filter((child) => child.type !== 'list')).trim()
      const lines: string[] = []

      if (text) {
        const marker = list.listType === 'number' ? `${number++}. ` : '- '
        const box = list.listType === 'check' ? `[${item.checked ? 'x' : ' '}] ` : ''
        width = marker.length
        lines.push(`${marker}${box}${indent(text, width)}`)
      }

      for (const child of nested) {
        lines.push(indent(`\n${listToMarkdown(child)}`, width).slice(1))
      }

      return joinLines(lines)
    }),
  )
}

const headingLevelOf = (node: LexicalNode) => Number(node.tag?.slice(1)) || 1

function blockToMarkdown(node: LexicalNode, headingShift: number): string {
  switch (node.type) {
    case 'heading': {
      const level = Math.min(headingLevelOf(node) + headingShift, MAX_HEADING_LEVEL)
      const text = inlineToMarkdown(node.children).replaceAll('\\\n', ' ').trim()

      return text && `${'#'.repeat(level)} ${text}`
    }
    case 'horizontalrule':
      return '---'
    case 'list':
      return listToMarkdown(node)
    case 'quote': {
      const text = inlineToMarkdown(node.children).trim()

      return text && `> ${text.replaceAll('\n', '\n> ')}`
    }
    default:
      return escapeBlockStart(inlineToMarkdown(node.children).trim())
  }
}

/**
 * Rich text from the CMS as Markdown. Payload has a converter of its own, but
 * it needs the whole editor config and keeps the headings at their level: here
 * they all move down together until none is above `headingLevel`, so they stay
 * under the section the text belongs to.
 */
export function richTextToMarkdown(
  content: LexicalContent | null | undefined,
  headingLevel = 3,
): string {
  const blocks = (content?.root?.children ?? []) as LexicalNode[]

  const highest = Math.min(
    ...blocks.filter(({ type }) => type === 'heading').map(headingLevelOf),
    MAX_HEADING_LEVEL,
  )
  const headingShift = Math.max(headingLevel - highest, 0)

  return joinBlocks(blocks.map((block) => blockToMarkdown(block, headingShift)))
}
