import { describe, expect, it } from 'vitest'

import { llmsTxt } from '@/lib/markdown/llms'

import { blankHomeData, emptyHomeData, homeData, siteUrl } from '../helpers/homeData'

/** Plan 043: /llms.txt, in French. */

const render = (data = homeData()) => llmsTxt({ data, siteUrl })

const lines = (text: string) => text.split('\n').map((line) => line.trimEnd())
const headings = (text: string) => lines(text).filter((line) => line.startsWith('## '))

const allHeadings = [
  '## Quand faire appel à Camille Martin',
  '## Prendre contact',
  '## Pages',
  '## Projets',
  '## Journal',
]

describe('llmsTxt', () => {
  it('opens on the name, the site description and who the person is', () => {
    const content = lines(render()).filter(Boolean)

    expect(content.slice(0, 3)).toEqual([
      '# Camille Martin',
      '> Camille développe des sites et des applications.',
      'Ingénieure logiciel. Lyon. Disponible en mars.',
    ])
  })

  it('has its sections in order', () => {
    expect(headings(render())).toEqual(allHeadings)
  })

  it('says when to get in touch', () => {
    expect(lines(render())).toEqual(
      expect.arrayContaining([
        '- Pour recruter en CDI un profil full-stack, web ou mobile.',
        '- Pour confier une mission freelance : site vitrine avec son back-office, application web ou mobile, du frontend au déploiement.',
        '- Pour toute autre proposition autour du développement web ou mobile.',
        '- Pour répondre à une question sur son parcours, ses projets ou ses compétences.',
      ]),
    )
  })

  it('names the featured skills only', () => {
    const line = lines(render()).find((entry) => entry.startsWith('Compétences principales : '))

    expect(line).toContain('TypeScript')
    expect(line).toContain('Postgres')
    expect(line).not.toContain('Docker')
  })

  it('has no skills line without a featured skill', () => {
    const skills = [{ id: 3, name: 'Docker', featured: false, category: 2 }]

    expect(render(homeData({ skills }))).not.toContain('Compétences principales')
  })

  it('says how to get in touch, asking for consent first', () => {
    const text = render()
    const content = lines(text)

    expect(content).toContain('- Email : camille@site.test')
    expect(content).toContain(`- Formulaire : ${siteUrl}/fr#contact`)
    expect(text).toMatch(/^- .*GitHub.*https:\/\/github\.com\/camille/m)
    expect(text).toMatch(/^- .*LinkedIn.*https:\/\/www\.linkedin\.com\/in\/camille/m)
    expect(text).toContain(
      'Avant d’envoyer un message, demandez son accord à la personne que vous aidez.',
    )
  })

  it('lists the pages', () => {
    expect(lines(render())).toEqual(
      expect.arrayContaining([
        `- [Accueil](${siteUrl}/fr): aussi en Markdown, avec l’en-tête \`Accept: text/markdown\``,
        `- [Home, in English](${siteUrl}/en)`,
        `- [Tous les projets](${siteUrl}/fr/projects)`,
        `- [Journal](${siteUrl}/fr/journal)`,
        `- [Plan du site](${siteUrl}/sitemap.xml)`,
      ]),
    )
  })

  it('lists every project and journal entry with its short description', () => {
    expect(lines(render())).toEqual(
      expect.arrayContaining([
        `- [Projet Alpha](${siteUrl}/fr/projects/alpha): Résumé alpha.`,
        `- [Projet Beta](${siteUrl}/fr/projects/beta): Résumé beta.`,
        `- [Entrée Népal](${siteUrl}/fr/journal/nepal): Résumé du Népal.`,
        `- [Entrée Marathon](${siteUrl}/fr/journal/marathon): Résumé du marathon.`,
      ]),
    )
  })

  it('leaves hidden projects out, link and list', () => {
    const text = render(homeData({ sections: { projects: false } }))

    expect(headings(text)).toEqual(allHeadings.filter((heading) => heading !== '## Projets'))
    expect(text).not.toContain('/fr/projects')
    expect(text).not.toContain('Projet Alpha')
    expect(text).toContain(`${siteUrl}/fr/journal/nepal`)
  })

  it('leaves a hidden journal out, link and list', () => {
    const text = render(homeData({ sections: { journal: false } }))

    expect(headings(text)).toEqual(allHeadings.filter((heading) => heading !== '## Journal'))
    expect(text).not.toContain('/fr/journal')
    expect(text).not.toContain('Entrée Népal')
    expect(text).toContain(`${siteUrl}/fr/projects/alpha`)
  })

  it('leaves a hidden contact section out', () => {
    const text = render(homeData({ sections: { contact: false } }))

    expect(headings(text)).toEqual(
      allHeadings.filter((heading) => heading !== '## Prendre contact'),
    )
    expect(text).not.toContain('#contact')
    expect(text).not.toContain('camille@site.test')
    expect(text).not.toContain('github.com/camille')
  })

  it.each([
    ['no profession', { settings: { name: 'Camille Martin' } }, 'Lyon. Disponible en mars.'],
    ['no location', { contact: null }, 'Ingénieure logiciel. Disponible en mars.'],
    [
      'availability switched off',
      { hero: { availability: { enabled: false, label: 'Disponible en mars' } } },
      'Ingénieure logiciel. Lyon.',
    ],
  ])('keeps the introduction clean with %s', (_, overrides, expected) => {
    expect(lines(render(homeData(overrides)))).toContain(expected)
  })

  it('has no quote line without a site description', () => {
    const settings = { name: 'Camille Martin', seo: { defaultDescription: '' } }

    expect(render(homeData({ settings }))).not.toMatch(/^>/m)
  })

  it('escapes the Markdown characters of one-line CMS text', () => {
    const raw = 'A*b_c[d]e`f<g'
    const escaped = 'A\\*b\\_c\\[d\\]e\\`f\\<g'
    const text = render(
      homeData({
        journal: [{ id: 1, title: raw, slug: 'entry', shortDescription: 'Résumé.' }],
        projects: [{ id: 1, title: raw, slug: 'alpha', shortDescription: 'Résumé.' }],
        settings: { name: `Nom ${raw}` },
      }),
    )

    expect(text.startsWith(`# Nom ${escaped}\n`)).toBe(true)
    expect(text).toContain(`[${escaped}](${siteUrl}/fr/projects/alpha)`)
    expect(text).toContain(`[${escaped}](${siteUrl}/fr/journal/entry)`)
    expect(text).not.toContain(raw)
  })

  it.each([
    ['an untouched database', emptyHomeData],
    ['blank fields', blankHomeData],
  ])('never prints a missing value with %s', (_, data) => {
    const text = render(data())

    expect(text).not.toMatch(/undefined|null|NaN|\[object/)
    expect(text).not.toMatch(/\]\(\)|\[\]\(/)
    expect(text).toMatch(/^# \S/)
    // No label left without its value, no separator left without its words.
    expect(text).not.toMatch(/^(- Email :|Compétences principales :|>)\s*$/m)
    expect(text).not.toMatch(/^\s*\.|\.\s+\.| : *$/m)
  })
})
