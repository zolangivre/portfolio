/** The q-value a media type is listed with, or 0 when it isn't listed. */
function quality(accept: string, mediaType: string): number {
  for (const entry of accept.toLowerCase().split(',')) {
    const [type, ...parameters] = entry.split(';').map((part) => part.trim())

    if (type === mediaType) {
      const q = parameters.find((parameter) => parameter.startsWith('q='))
      const value = q ? Number.parseFloat(q.slice(2)) : 1

      return Number.isFinite(value) ? value : 1
    }
  }

  return 0
}

/**
 * Whether an `Accept` header asks for Markdown over HTML: AI agents list
 * `text/markdown`, browsers never do. A wildcard alone asks for nothing in
 * particular and gets the page.
 */
export function prefersMarkdown(accept: string | null | undefined): boolean {
  if (!accept) return false

  const markdown = quality(accept, 'text/markdown')

  return markdown > 0 && markdown >= quality(accept, 'text/html')
}
