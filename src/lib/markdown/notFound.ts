import type { Dictionary } from '@/lib/i18n/dictionary'
import type { Locale } from '@/lib/locale'

import { joinBlocks, joinLines, linkItem } from './text'

type NotFoundMarkdownOptions = {
  dictionary: Dictionary
  locale: Locale
  siteUrl: string
}

/** The 404 page for an agent: what happened, and where to go from here. */
export function notFoundMarkdown({ dictionary, locale, siteUrl }: NotFoundMarkdownOptions): string {
  const { markdown, notFound } = dictionary

  return `${joinBlocks([
    `# ${notFound.title}`,
    notFound.description,
    joinLines([
      linkItem(notFound.home, `${siteUrl}/${locale}`),
      linkItem(markdown.sitemapLabel, `${siteUrl}/sitemap.xml`),
      linkItem(markdown.llmsLabel, `${siteUrl}/llms.txt`),
    ]),
  ])}\n`
}
