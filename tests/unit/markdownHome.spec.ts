import { describe, expect, it } from 'vitest'

import { formatMonthRange } from '@/lib/dates'
import { getDictionary } from '@/lib/i18n/dictionary'
import type { Locale } from '@/lib/locale'
import { homeMarkdown } from '@/lib/markdown/home'

import { blankHomeData, emptyHomeData, homeData, siteUrl } from '../helpers/homeData'

/** Plan 043: the homepage as Markdown, from the same data as the page. */

const render = (data = homeData(), locale: Locale = 'fr') =>
  homeMarkdown({ data, dictionary: getDictionary(locale), locale, siteUrl })

const sectionTitles = (markdown: string) =>
  [...markdown.matchAll(/^## (.+?)\s*$/gm)].map((match) => match[1])

const defaultTitles = [
  'Titre projets',
  'Titre expérience',
  'Titre formation',
  'Titre compétences',
  'Titre à propos',
  'Titre journal',
  'Titre témoignages',
  'Titre contact',
]

describe('homeMarkdown', () => {
  it('opens on the name, then the profession, availability and hero text', () => {
    const markdown = render()
    const intro = markdown.slice(0, markdown.indexOf('\n## '))

    expect(markdown.startsWith('# Camille Martin\n')).toBe(true)
    expect(intro).toContain('Ingénieure logiciel')
    expect(intro).toContain('Disponible en mars')
    expect(intro).toContain('Titre du hero')
    expect(intro).toContain('Texte du hero.')
  })

  it('has one level 2 heading per section, in the default order', () => {
    expect(sectionTitles(render())).toEqual(defaultTitles)
  })

  it('follows the order chosen in the admin', () => {
    const homeOrder = [
      'contact',
      'about',
      'testimonials',
      'projects',
      'journal',
      'skills',
      'experience',
      'education',
    ]

    expect(sectionTitles(render(homeData({ sections: { homeOrder } })))).toEqual([
      'Titre contact',
      'Titre à propos',
      'Titre témoignages',
      'Titre projets',
      'Titre journal',
      'Titre compétences',
      'Titre expérience',
      'Titre formation',
    ])
  })

  it('gives each section its description', () => {
    const markdown = render()

    for (const description of [
      'Texte projets.',
      'Texte expérience.',
      'Texte formation.',
      'Texte compétences.',
      'Texte à propos.',
      'Texte journal.',
      'Texte témoignages.',
      'Texte contact.',
    ]) {
      expect(markdown).toContain(description)
    }
  })

  it.each(['fr', 'en'] as const)('falls back to the %s section copy', (locale) => {
    const dictionary = getDictionary(locale)
    const markdown = render(homeData({ about: null, contact: null, sectionsContent: null }), locale)

    expect(sectionTitles(markdown)).toEqual([
      dictionary.projects.title,
      dictionary.experience.title,
      dictionary.education.title,
      dictionary.skills.title,
      dictionary.about.fallbackTitle,
      dictionary.journal.title,
      dictionary.testimonials.title,
      dictionary.contact.fallbackTitle,
    ])
    expect(markdown).toContain(dictionary.projects.description)
  })

  it.each([
    ['projects', 'Titre projets', ['Projet Alpha', '/fr/projects/']],
    ['experience', 'Titre expérience', ['Entreprise Verte', 'Développeur full-stack']],
    ['education', 'Titre formation', ['École Bleue', 'Master Informatique']],
    ['skills', 'Titre compétences', ['Langages', 'Postgres']],
    ['about', 'Titre à propos', ['Texte à propos.']],
    ['journal', 'Titre journal', ['Entrée Népal', '/fr/journal/']],
    ['testimonials', 'Titre témoignages', ['Un travail remarquable.', 'Dominique Petit']],
    ['contact', 'Titre contact', ['camille@site.test', 'Lyon', 'github.com/camille', 'cv.pdf']],
  ])('leaves the %s section out when hidden', (key, title, contents) => {
    const markdown = render(homeData({ sections: { [key]: false } }))

    expect(sectionTitles(markdown)).toEqual(defaultTitles.filter((entry) => entry !== title))

    for (const content of contents) {
      expect(markdown).not.toContain(content)
    }
  })

  it('keeps the name as the title when the hero is hidden, without the hero text', () => {
    const markdown = render(homeData({ sections: { hero: false } }))

    expect(markdown.startsWith('# Camille Martin\n')).toBe(true)
    expect(markdown).not.toContain('Texte du hero.')
  })

  it.each(['fr', 'en'] as const)('links every project and journal entry in %s', (locale) => {
    const markdown = render(homeData(), locale)

    for (const [title, path] of [
      ['Projet Alpha', 'projects/alpha'],
      ['Projet Beta', 'projects/beta'],
      ['Entrée Népal', 'journal/nepal'],
      ['Entrée Marathon', 'journal/marathon'],
    ]) {
      expect(markdown).toContain(`[${title}](${siteUrl}/${locale}/${path})`)
    }
  })

  it.each(['fr', 'en'] as const)('dates the experiences and education in %s', (locale) => {
    const { present } = getDictionary(locale).experience
    const markdown = render(homeData(), locale)

    expect(markdown).toContain(formatMonthRange('2023-04-01T12:00:00.000Z', null, locale, present))
    expect(markdown).toContain(
      formatMonthRange('2019-09-01T12:00:00.000Z', '2021-06-01T12:00:00.000Z', locale, present),
    )
  })

  it('tells each experience and education with its text', () => {
    const markdown = render()

    for (const content of [
      'Développeur full-stack',
      'Entreprise Verte',
      'Texte d’expérience.',
      'Master Informatique',
      'École Bleue',
      'Texte de formation.',
    ]) {
      expect(markdown).toContain(content)
    }
  })

  it('lists the skills under their category', () => {
    const markdown = render()
    const start = markdown.indexOf('## Titre compétences')
    const skills = markdown.slice(start, markdown.indexOf('\n## ', start + 1))

    expect(skills.indexOf('Langages')).toBeGreaterThan(-1)
    expect(skills.indexOf('TypeScript')).toBeGreaterThan(skills.indexOf('Langages'))
    expect(skills.indexOf('Données')).toBeGreaterThan(skills.indexOf('TypeScript'))

    for (const name of ['Postgres', 'Docker']) {
      expect(skills.indexOf(name)).toBeGreaterThan(skills.indexOf('Données'))
    }
  })

  it('quotes the testimonials', () => {
    const markdown = render()

    expect(markdown).toMatch(/^> .*Un travail remarquable\./m)
    expect(markdown).toContain('Dominique Petit')
  })

  it('gives the contact details: email, city, links and CV', () => {
    const markdown = render()

    for (const content of [
      'camille@site.test',
      'Lyon',
      'https://github.com/camille',
      'https://www.linkedin.com/in/camille',
      'https://media.site.test/cv.pdf',
    ]) {
      expect(markdown).toContain(content)
    }
  })

  it.each([
    ['fr', 'en', 'In English', 'Plan du site', 'Présentation pour les agents'],
    ['en', 'fr', 'En français', 'Sitemap', 'Overview for agents'],
  ] as const)(
    'ends the %s page with links to the other language, sitemap and llms.txt',
    (locale, other, otherLabel, sitemapLabel, llmsLabel) => {
      const markdown = render(homeData(), locale)
      const footer = markdown.slice(markdown.lastIndexOf('\n## '))

      expect(footer).toContain(`[${otherLabel}](${siteUrl}/${other})`)
      expect(footer).toContain(`[${sitemapLabel}](${siteUrl}/sitemap.xml)`)
      expect(footer).toContain(`[${llmsLabel}](${siteUrl}/llms.txt)`)
    },
  )

  it('escapes the Markdown characters of one-line CMS text', () => {
    const raw = 'A*b_c[d]e`f<g'
    const escaped = 'A\\*b\\_c\\[d\\]e\\`f\\<g'
    const markdown = render(
      homeData({
        projects: [{ id: 1, title: raw, slug: 'alpha', shortDescription: 'Résumé.' }],
        settings: { name: `Nom ${raw}`, profession: `Métier ${raw}` },
        sectionsContent: { skills: { title: `Section ${raw}` } },
      }),
    )

    expect(markdown.startsWith(`# Nom ${escaped}\n`)).toBe(true)
    expect(markdown).toContain(`Métier ${escaped}`)
    expect(markdown).toContain(`## Section ${escaped}`)
    expect(markdown).toContain(`[${escaped}](${siteUrl}/fr/projects/alpha)`)
    expect(markdown).not.toContain(raw)
  })

  it.each([
    ['an untouched database', emptyHomeData],
    ['blank fields', blankHomeData],
  ])('never prints a missing value with %s', (_, data) => {
    for (const locale of ['fr', 'en'] as const) {
      const markdown = render(data(), locale)

      expect(markdown).not.toMatch(/undefined|null|NaN|Invalid Date|\[object/)
      expect(markdown).not.toMatch(/\]\(\)|\[\]\(|mailto:(?![^\s)]*@)/)
      expect(markdown).toMatch(/^# \S/)
    }
  })

  it('names the site as the page does when the settings have no name', () => {
    expect(render(emptyHomeData()).startsWith('# Portfolio\n')).toBe(true)
  })

  it('leaves out an availability that is switched off', () => {
    const markdown = render(
      homeData({
        hero: { title: 'Titre', availability: { enabled: false, label: 'Disponible en mars' } },
      }),
    )

    expect(markdown).not.toContain('Disponible en mars')
  })

  it('lists the technologies of a project and an experience, without the trashed ones', () => {
    const technologies = [{ id: 1, name: 'React' }, null, { id: 2, name: 'Node.js' }]
    const [project] = homeData().projects
    const [experience] = homeData().experiences
    const data = homeData({
      experiences: [{ ...experience, technologies }],
      projects: [{ ...project, technologies }],
    })

    expect(render(data).match(/Technologies\u00a0: React, Node\.js$/gm)).toHaveLength(2)
    expect(render(data, 'en').match(/Technologies: React, Node\.js$/gm)).toHaveLength(2)
  })

  it('lists the products of an experience with their links', () => {
    const [experience] = homeData().experiences
    const products = [
      { name: 'Praatje', summary: 'App mobile', appStore: 'https://apps.test/p', website: null },
      { name: 'Mesh', summary: 'Plateforme' },
    ]

    const markdown = render(homeData({ experiences: [{ ...experience, products }] }))

    expect(markdown).toContain(
      '- Praatje: App mobile [App Store](https://apps.test/p)\n- Mesh: Plateforme\n',
    )
  })

  it('tells the About text and its cards', () => {
    const { description } = homeData().about!
    const markdown = render(
      homeData({
        about: {
          title: 'À propos',
          body: description,
          pointGroups: [{ title: 'Judo', content: description }],
        },
      }),
    )

    expect(markdown).toContain('## À propos\n\nTexte à propos.\n\n### Judo\n\nTexte à propos.')
  })

  it('does not repeat the name when it is the hero title', () => {
    const markdown = render(
      homeData({
        hero: { title: 'Camille Martin', highlights: [{ value: 'Judo' }, { value: ' ' }] },
      }),
    )

    expect(markdown.match(/Camille Martin/g)).toHaveLength(1)
    expect(markdown).toContain('\n- Judo\n')
  })

  it('leaves an empty journal out, and says when another list is empty', () => {
    const { experience, journal, projects } = getDictionary('fr')
    const markdown = render(homeData({ experiences: [], journal: [], projects: [] }))

    expect(sectionTitles(markdown)).not.toContain('Titre journal')
    expect(markdown).not.toContain(journal.emptyState)
    expect(markdown).toContain(projects.emptyState)
    expect(markdown).toContain(experience.emptyState)
  })

  it('keeps every paragraph of a testimonial in its quote, with who said it', () => {
    const testimonials = [
      {
        id: 1,
        author: 'Dominique Petit',
        role: 'Autrice',
        company: { id: 1, name: 'Éditions' },
        quote: 'Un.\n\nDeux.',
      },
    ]

    expect(render(homeData({ testimonials }))).toContain(
      '> Un.\n>\n> Deux.\n>\n> — Dominique Petit, Autrice, Éditions',
    )
  })

  it('says what the page says around the hero, a company, a school and uncategorized skills', () => {
    const [experience] = homeData().experiences
    const [entry] = homeData().education
    const markdown = render(
      homeData({
        education: [{ ...entry, school: { id: 1, name: 'École', description: 'Une école.' } }],
        experiences: [
          { ...experience, company: { id: 1, name: 'Lab', description: 'Un studio.' } },
        ],
        hero: { eyebrow: 'Web | Mobile', title: 'Titre du hero' },
        skills: [{ id: 1, name: 'Docker', category: null }],
      }),
    )

    expect(markdown).toContain('\n\nWeb | Mobile\n\nTitre du hero\n\n')
    expect(markdown).toContain('\n\nUn studio.\n\n')
    expect(markdown).toContain('\n\nUne école.\n\n')
    expect(markdown).toContain('- Compétences\u00a0: Docker')
  })

  it('does not let a highlight open a quote or a list', () => {
    const highlights = [{ value: '>10 projets' }, { value: '2. Judo' }]

    expect(render(homeData({ hero: { title: 'Titre', highlights } }))).toContain(
      '- \\>10 projets\n- 2\\. Judo\n',
    )
  })

  it('gives the full address of a CV stored on the site itself', () => {
    const hero = { resumeCta: { label: 'Mon CV', file: { id: 9, url: '/api/media/file/cv.pdf' } } }

    expect(render(homeData({ hero }))).toContain(`[Mon CV](${siteUrl}/api/media/file/cv.pdf`)
  })
})
