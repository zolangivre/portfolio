import { cleanup, render, screen, within } from '@testing-library/react'
import type { ReactNode } from 'react'
import { afterEach, describe, expect, it, vi } from 'vitest'

import { HomeSections, type HomeData } from '@/app/(frontend)/[locale]/HomeSections'
import type { HomeSectionKey } from '@/lib/homeOrder'
import { getDictionary } from '@/lib/i18n/dictionary'
import type { Hero, Journal, SectionsContent, SectionsVisibility, Setting } from '@/payload-types'

// The sections are not under test: each is a bare h2, as the real ones render
// (SectionHeader). Only HeroSection owns the page's h1.
vi.mock('@/components/sections/HeroSection', () => ({
  HeroSection: () => <h1>Titre du hero</h1>,
}))
vi.mock('@/components/ui/Reveal', () => ({
  Reveal: ({ children }: { children: ReactNode }) => <>{children}</>,
}))
vi.mock('@/components/sections/AboutSection', () => ({ AboutSection: () => <h2>AboutSection</h2> }))
vi.mock('@/components/sections/ContactSection', () => ({
  // Shows which hero it is handed.
  ContactSection: ({ hero }: { hero?: { title: string } | null }) => (
    <section aria-label="contact">
      <h2>ContactSection</h2>
      <p>{hero?.title}</p>
    </section>
  ),
}))
vi.mock('@/components/sections/EducationSection', () => ({
  EducationSection: () => <h2>EducationSection</h2>,
}))
vi.mock('@/components/sections/ExperienceSection', () => ({
  ExperienceSection: () => <h2>ExperienceSection</h2>,
}))
// Shows what it is handed: the heading copy and the entries.
vi.mock('@/components/sections/JournalPreviewSection', () => ({
  JournalPreviewSection: ({
    content,
    entries,
  }: {
    content: { title: string }
    entries: { id: number; title: string }[]
  }) => (
    <section aria-label="journal preview">
      <h2>JournalPreviewSection</h2>
      <p>{content.title}</p>
      <ul>
        {entries.map((entry) => (
          <li key={entry.id}>{entry.title}</li>
        ))}
      </ul>
    </section>
  ),
}))
// Shows the layout it is handed.
vi.mock('@/components/sections/ProjectsSection', () => ({
  ProjectsSection: ({ layout }: { layout?: string | null }) => (
    <section aria-label="projects">
      <h2>ProjectsSection</h2>
      <p>{layout}</p>
    </section>
  ),
}))
// Shows how many projects it is handed.
vi.mock('@/components/sections/SkillsSection', () => ({
  SkillsSection: ({ projects }: { projects: unknown[] }) => (
    <section aria-label="skills">
      <h2>SkillsSection</h2>
      <p>{projects.length} projets transmis</p>
    </section>
  ),
}))
vi.mock('@/components/sections/TestimonialsSection', () => ({
  TestimonialsSection: () => <h2>TestimonialsSection</h2>,
}))

const dictionary = getDictionary('fr')

const data = (sections: Partial<SectionsVisibility> | null, name?: string): HomeData => ({
  about: null,
  contact: null,
  education: [],
  experiences: [],
  hero: null,
  journal: [],
  projects: [],
  sections: sections as SectionsVisibility | null,
  sectionsContent: null,
  settings: name ? ({ name } as Setting) : null,
  skills: [],
  testimonials: [],
})

const mount = (home: HomeData) =>
  render(<HomeSections data={home} dictionary={dictionary} locale="fr" />)

afterEach(cleanup)

describe('HomeSections h1', () => {
  it('renders exactly one h1 when the hero is shown', () => {
    mount(data({ hero: true }, 'Zolan Givre'))

    expect(screen.getAllByRole('heading', { level: 1 })).toHaveLength(1)
    expect(screen.getByRole('heading', { level: 1 }).textContent).toBe('Titre du hero')
  })

  it('renders exactly one h1 when sections is not set at all', () => {
    mount(data(null, 'Zolan Givre'))

    expect(screen.getAllByRole('heading', { level: 1 })).toHaveLength(1)
  })

  it('renders a screen-reader-only h1 with the site name when the hero is hidden', () => {
    mount(data({ hero: false }, 'Zolan Givre'))

    const headings = screen.getAllByRole('heading', { level: 1 })

    expect(headings).toHaveLength(1)
    expect(headings[0]!.textContent).toBe('Zolan Givre')
    expect(headings[0]!.classList.contains('sr-only')).toBe(true)
  })

  it('falls back to meta.fallbackName when the site has no name', () => {
    mount(data({ hero: false }))

    // fr and en share the same fallback (plan 014).
    expect(screen.getByRole('heading', { level: 1 }).textContent).toBe('Portfolio')
  })

  it('leaves the sections as h2', () => {
    mount(data({ hero: false }, 'Zolan Givre'))

    expect(screen.getAllByRole('heading', { level: 2 }).length).toBeGreaterThan(0)
  })
})

describe('HomeSections journal preview', () => {
  const entries = [
    { id: 1, title: 'Népal' },
    { id: 2, title: 'Vietnam' },
  ] as Journal[]

  const home = (sections: Partial<SectionsVisibility> | null, journal = entries): HomeData => ({
    ...data(sections),
    journal,
  })

  const preview = () => screen.queryByRole('heading', { name: 'JournalPreviewSection' })

  const headings = () =>
    screen.getAllByRole('heading', { level: 2 }).map((heading) => heading.textContent)

  it.each([
    ['not set at all', null],
    ['turned on', { journal: true }],
  ])('shows it when the journal is %s and has entries', (_, sections) => {
    mount(home(sections))

    expect(preview()).not.toBeNull()
  })

  it('hands it the entries and the journal heading of the dictionary', () => {
    mount(home(null))

    const section = within(screen.getByRole('region', { name: 'journal preview' }))

    expect(section.getByText(dictionary.journal.title)).toBeDefined()
    expect(section.getAllByRole('listitem').map((item) => item.textContent)).toStrictEqual([
      'Népal',
      'Vietnam',
    ])
  })

  it('hands it the journal heading written in the admin', () => {
    mount({
      ...home(null),
      sectionsContent: { journal: { title: 'Carnet de route' } } as SectionsContent,
    })

    expect(screen.getByText('Carnet de route')).toBeDefined()
  })

  it('hides it when the journal is turned off', () => {
    mount(home({ journal: false }))

    expect(preview()).toBeNull()
  })

  it('hides it when no entry is published', () => {
    mount(home({ journal: true }, []))

    expect(preview()).toBeNull()
  })

  it('places it right after About, before the testimonials', () => {
    mount(home(null))

    const order = headings()
    const about = order.indexOf('AboutSection')

    expect(order.slice(about, about + 3)).toStrictEqual([
      'AboutSection',
      'JournalPreviewSection',
      'TestimonialsSection',
    ])
  })

  it('keeps its place when About is hidden', () => {
    mount(home({ about: false }))

    const order = headings()
    const skills = order.indexOf('SkillsSection')

    expect(order.slice(skills, skills + 3)).toStrictEqual([
      'SkillsSection',
      'JournalPreviewSection',
      'TestimonialsSection',
    ])
  })
})

describe('HomeSections order', () => {
  // The order of the home page before it could be chosen.
  const defaultOrder: HomeSectionKey[] = [
    'projects',
    'experience',
    'education',
    'skills',
    'about',
    'journal',
    'testimonials',
    'contact',
  ]
  const component: Record<HomeSectionKey, string> = {
    about: 'AboutSection',
    contact: 'ContactSection',
    education: 'EducationSection',
    experience: 'ExperienceSection',
    journal: 'JournalPreviewSection',
    projects: 'ProjectsSection',
    skills: 'SkillsSection',
    testimonials: 'TestimonialsSection',
  }
  const chosen: HomeSectionKey[] = [
    'contact',
    'about',
    'testimonials',
    'journal',
    'skills',
    'education',
    'experience',
    'projects',
  ]

  const home = (sections: Partial<SectionsVisibility> | null): HomeData => ({
    ...data(sections),
    journal: [{ id: 1, title: 'Népal' }] as Journal[],
    projects: [{ id: 1 }] as HomeData['projects'],
  })

  const headings = () =>
    screen.getAllByRole('heading', { level: 2 }).map((heading) => heading.textContent)

  const named = (keys: HomeSectionKey[]) => keys.map((key) => component[key])

  it.each([
    ['no visibility settings', null],
    ['no order', {}],
    ['a null order', { homeOrder: null }],
    ['an empty order', { homeOrder: [] }],
    ['the default order', { homeOrder: defaultOrder }],
  ])('keeps the usual order with %s', (_, sections) => {
    mount(home(sections))

    expect(headings()).toStrictEqual(named(defaultOrder))
  })

  it('follows the chosen order', () => {
    mount(home({ homeOrder: chosen }))

    expect(headings()).toStrictEqual(named(chosen))
  })

  it('puts the sections left out of the list at the end', () => {
    mount(home({ homeOrder: ['contact', 'about'] }))

    expect(headings()).toStrictEqual(
      named([
        'contact',
        'about',
        'projects',
        'experience',
        'education',
        'skills',
        'journal',
        'testimonials',
      ]),
    )
  })

  it('leaves a hidden section out of the middle of a chosen order', () => {
    mount(home({ homeOrder: chosen, testimonials: false }))

    expect(headings()).toStrictEqual(named(chosen.filter((key) => key !== 'testimonials')))
  })

  it('still hides a journal with no entry', () => {
    mount({ ...home({ homeOrder: chosen }), journal: [] })

    expect(headings()).toStrictEqual(named(chosen.filter((key) => key !== 'journal')))
  })

  it.each([
    ['shown', true, '1 projets transmis'],
    ['hidden', false, '0 projets transmis'],
  ])('hands the skills the right projects when they are %s and come after', (_, projects, text) => {
    mount(home({ homeOrder: ['skills', 'projects'], projects }))

    expect(headings()[0]).toBe('SkillsSection')
    expect(within(screen.getByRole('region', { name: 'skills' })).getByText(text)).toBeDefined()
  })

  it.each([
    ['the hero', true, 'Titre du hero'],
    ['the hidden h1', false, 'Portfolio'],
  ])('keeps %s above the first section of a chosen order', (_, hero, title) => {
    mount(home({ hero, homeOrder: chosen }))

    const [first, second] = screen.getAllByRole('heading')

    expect(first!.tagName).toBe('H1')
    expect(first!.textContent).toBe(title)
    expect(second!.textContent).toBe('ContactSection')
  })
})

describe('HomeSections projects', () => {
  it('hands the section the layout picked in the admin', () => {
    mount({
      ...data(null),
      sectionsContent: { projects: { layout: 'grid', title: 'Projets' } } as SectionsContent,
    })

    const section = within(screen.getByRole('region', { name: 'projects' }))

    expect(section.getByText('grid')).toBeDefined()
  })
})

describe('HomeSections contact card', () => {
  // The card reads the availability and the CV from the hero, which stays
  // their only source even while the hero section itself is turned off.
  it.each([
    ['shown', null],
    ['hidden', { hero: false }],
  ])('hands the hero to the contact section when the hero is %s', (_, sections) => {
    mount({ ...data(sections), hero: { title: 'Le hero' } as Hero })

    const contact = within(screen.getByRole('region', { name: 'contact' }))

    expect(contact.getByText('Le hero')).toBeDefined()
  })
})
