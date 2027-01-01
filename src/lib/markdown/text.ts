/** Backslash-escapes what Markdown would read as formatting, a link or HTML. */
export function escapeMarkdown(text: string): string {
  return text.replace(/[\\`*_[\]<]/g, '\\$&')
}

/**
 * Escapes what would open a list, a heading or a quote at the start of a line:
 * "- ", "1. ", "# ", and ">" even with no space after it (">10 projets").
 */
export function escapeBlockStart(text: string): string {
  return text.replace(/^(?=>|[#+-]+\s)/, '\\').replace(/^(\d+)(?=[.)]\s)/, '$1\\')
}

/**
 * A one-line CMS text (title, name) ready to go in a Markdown line. Only plain
 * spaces and line breaks collapse: French keeps its non-breaking spaces.
 */
export function inlineText(text: string | null | undefined): string {
  return escapeBlockStart(escapeMarkdown((text ?? '').replace(/[ \t\r\n]+/g, ' ').trim()))
}

/** An address as a link target: a space or a parenthesis would end it early. */
const linkTarget = (url: string) =>
  url.trim().replace(/\s/g, '%20').replaceAll('(', '%28').replaceAll(')', '%29')

/** `label` is Markdown already (see `inlineText`). */
export function markdownLink(label: string, url: string): string {
  return `[${label}](${linkTarget(url)})`
}

/** A list item linking to a page, with its description when it has one. */
export function linkItem(title: string, url: string, description?: string | null): string {
  const text = inlineText(description)

  return `- ${markdownLink(inlineText(title), url)}${text ? `: ${text}` : ''}`
}

/** Blocks separated by a blank line, without the empty ones. */
export function joinBlocks(blocks: (string | null | undefined | false)[]): string {
  return blocks.filter(Boolean).join('\n\n')
}

/** Lines of one block, without the empty ones. */
export function joinLines(lines: (string | null | undefined | false)[]): string {
  return lines.filter(Boolean).join('\n')
}
