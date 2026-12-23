import { describe, expect, it } from 'vitest'

import { technologyKey, toSkillItems } from '@/lib/skillItems'
import type { Category, Project, Skill } from '@/payload-types'

const frontend = { _order: 'a0', id: 1, name: 'Frontend' } as Category
const mobile = { _order: 'a1', id: 2, name: 'Mobile' } as Category

const skill = (id: number, name: string, category: unknown, extra: Partial<Skill> = {}) =>
  ({ category, id, name, ...extra }) as Skill

const project = (id: number, title: string, technologies: unknown[]) =>
  ({
    id,
    slug: `p${id}`,
    technologies: technologies.map((name) => (typeof name === 'string' ? { name } : name)),
    title,
  }) as unknown as Project

const options = { fallbackCategory: 'Compétences', locale: 'fr' } as const

describe('technologyKey', () => {
  it.each([
    ['Tailwind CSS', 'TailwindCSS'],
    ['Swift', 'Swift (iOS)'],
    ['Node.js', 'NodeJS'],
  ])('matches %s and %s', (a, b) => {
    expect(technologyKey(a)).toBe(technologyKey(b))
  })

  it('tells C, C++ and C# apart, and React from React Native', () => {
    expect(new Set(['C', 'C++', 'C#', 'React', 'React Native'].map(technologyKey)).size).toBe(5)
  })
})

describe('toSkillItems', () => {
  it('links a skill to the projects that used it, in their order', () => {
    const [swift] = toSkillItems(
      [skill(1, 'Swift (iOS)', mobile)],
      [
        project(7, 'FestiMobile', ['Swift']),
        project(3, 'Web', ['React']),
        project(5, 'App', ['Swift']),
      ],
      { ...options, locale: 'en' },
    )

    expect(swift!.projects).toEqual([
      { href: '/en/projects/p7', id: 7, title: 'FestiMobile' },
      { href: '/en/projects/p5', id: 5, title: 'App' },
    ])
  })

  it('counts a project once, and skips technologies in the trash or not populated', () => {
    const [react] = toSkillItems(
      [skill(1, 'React', frontend)],
      [
        project(1, 'A', ['React', 'react', null, 12]),
        { ...project(2, 'B', []), technologies: null } as Project,
      ],
      options,
    )

    expect(react!.projects.map(({ title }) => title)).toEqual(['A'])
  })

  it('orders by category then name, and carries what the layouts show', () => {
    const items = toSkillItems(
      [
        skill(1, 'Expo', mobile, { featured: true, invertLogoInDarkMode: true }),
        skill(2, 'Vite', frontend, { logo: { id: 1, url: '/vite.svg' } as never }),
        skill(3, 'React', frontend, { featured: null }),
        skill(4, 'Judo', null),
      ],
      [],
      options,
    )

    expect(items.map(({ category, name }) => `${category}: ${name}`)).toEqual([
      'Frontend: React',
      'Frontend: Vite',
      'Mobile: Expo',
      'Compétences: Judo',
    ])
    expect(items[0]).toMatchObject({ featured: false, invertLogo: false, logo: null, projects: [] })
    expect(items[1]!.logo).toContain('/vite.svg')
    expect(items[2]).toMatchObject({ featured: true, invertLogo: true })
  })
})
