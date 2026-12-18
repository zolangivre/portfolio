import { cleanup, render, screen } from '@testing-library/react'
import type { ReactNode } from 'react'
import { afterEach, describe, expect, it, vi } from 'vitest'

import { HomeSections, type HomeData } from '@/app/(frontend)/[locale]/HomeSections'
import { getDictionary } from '@/lib/i18n/dictionary'
import type { SectionsVisibility, Setting } from '@/payload-types'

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
  ContactSection: () => <h2>ContactSection</h2>,
}))
vi.mock('@/components/sections/EducationSection', () => ({
  EducationSection: () => <h2>EducationSection</h2>,
}))
vi.mock('@/components/sections/ExperienceSection', () => ({
  ExperienceSection: () => <h2>ExperienceSection</h2>,
}))
vi.mock('@/components/sections/ProjectsSection', () => ({
  ProjectsSection: () => <h2>ProjectsSection</h2>,
}))
vi.mock('@/components/sections/SkillsSection', () => ({
  SkillsSection: () => <h2>SkillsSection</h2>,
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
