import { describe, expect, it } from 'vitest'

import { getDictionary } from '@/lib/i18n/dictionary'
import { notFoundMarkdown } from '@/lib/markdown/notFound'

/** Plan 043: the body of a 404 asked for in Markdown. */

const siteUrl = 'https://site.test'

describe('notFoundMarkdown', () => {
  it('says in French that the page does not exist, and where to go', () => {
    const markdown = notFoundMarkdown({ dictionary: getDictionary('fr'), locale: 'fr', siteUrl })

    expect(markdown.trim()).toBe(
      [
        '# Cette page n’existe pas.',
        '',
        'Le lien est peut-être obsolète, ou la page a été dépubliée. Le reste du site est toujours là.',
        '',
        '- [Retour à l’accueil](https://site.test/fr)',
        '- [Plan du site](https://site.test/sitemap.xml)',
        '- [Présentation pour les agents](https://site.test/llms.txt)',
      ].join('\n'),
    )
  })

  it('says it in English, linking the English home', () => {
    const markdown = notFoundMarkdown({ dictionary: getDictionary('en'), locale: 'en', siteUrl })

    expect(markdown.trim()).toBe(
      [
        '# This page does not exist.',
        '',
        'The link may be outdated, or the page may have been unpublished. Everything else is still where you left it.',
        '',
        '- [Back to home](https://site.test/en)',
        '- [Sitemap](https://site.test/sitemap.xml)',
        '- [Overview for agents](https://site.test/llms.txt)',
      ].join('\n'),
    )
  })
})
