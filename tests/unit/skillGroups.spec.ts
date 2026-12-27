import { describe, expect, it } from 'vitest'

import { groupSkills, type SkillGroup } from '@/lib/skillGroups'
import type { Category, Skill } from '@/payload-types'

/**
 * Signature under test: `groupSkills(skills: Skill[]): { featured: Skill[]; groups: SkillGroup[] }`
 * (plan 027) — the featured skills in one flat list, the rest by category.
 * Both follow the order of the categories (`_order`, then name), and a skill
 * without a category goes last.
 */

const category = (id: number, name: string, order?: string) =>
  ({ _order: order, group: 'tech', id, name, slug: name.toLowerCase() }) as Category

// Their names sort the other way round from their `_order`.
const frontend = category(1, 'Frontend', 'a0')
const backend = category(2, 'Backend', 'a1')
const tools = category(3, 'Outils', 'a2')

let nextId = 0

const skill = (name: string, of: Category | number | null | undefined, featured?: boolean | null) =>
  ({ category: of, featured, id: ++nextId, name }) as unknown as Skill

const names = (skills: Skill[]) => skills.map(({ name }) => name)

// The order of the skills inside a category isn't promised: compared sorted.
const summary = (groups: SkillGroup[]) =>
  groups.map((group) => [group.category?.name ?? null, names(group.skills).sort()])

describe('groupSkills: featured and the rest', () => {
  it('lists the featured skills apart and never repeats them in the groups', () => {
    const { featured, groups } = groupSkills([
      skill('React', frontend, true),
      skill('Sass', frontend, false),
      skill('Node.js', backend, true),
      skill('Express', backend, false),
    ])

    expect(names(featured)).toEqual(['React', 'Node.js'])
    expect(summary(groups)).toEqual([
      ['Frontend', ['Sass']],
      ['Backend', ['Express']],
    ])
  })

  it('returns the skill documents themselves', () => {
    const react = skill('React', frontend, true)
    const sass = skill('Sass', frontend, false)

    const { featured, groups } = groupSkills([react, sass])

    expect(featured[0]).toBe(react)
    expect(groups[0]!.skills[0]).toBe(sass)
    expect(groups[0]!.category).toBe(frontend)
  })

  it.each([
    ['false', false],
    ['null (row saved before the field)', null],
    ['undefined', undefined],
  ])('does not feature a skill whose `featured` is %s', (_, value) => {
    const { featured, groups } = groupSkills([skill('React', frontend, value)])

    expect(featured).toEqual([])
    expect(summary(groups)).toEqual([['Frontend', ['React']]])
  })

  it('keeps every featured skill, past the 6 to 8 the admin advises', () => {
    const many = Array.from({ length: 12 }, (_, index) =>
      skill(`Techno ${String(index).padStart(2, '0')}`, frontend, true),
    )

    expect(names(groupSkills(many).featured)).toEqual(names(many))
  })

  it('drops a category emptied by its featured skills', () => {
    const { groups } = groupSkills([
      skill('React', frontend, true),
      skill('Next.js', frontend, true),
      skill('Express', backend),
    ])

    expect(summary(groups)).toEqual([['Backend', ['Express']]])
  })

  it('has no group left when every skill is featured', () => {
    const { featured, groups } = groupSkills([
      skill('React', frontend, true),
      skill('Node.js', backend, true),
    ])

    expect(featured).toHaveLength(2)
    expect(groups).toEqual([])
  })

  it('returns two empty lists for no skill at all', () => {
    expect(groupSkills([])).toEqual({ featured: [], groups: [] })
  })
})

describe('groupSkills: order', () => {
  it('orders the featured skills by category, then by name', () => {
    const { featured } = groupSkills([
      skill('Docker', tools, true),
      skill('PostgreSQL', backend, true),
      skill('TypeScript', frontend, true),
      skill('Node.js', backend, true),
      skill('Next.js', frontend, true),
    ])

    expect(names(featured)).toEqual(['Next.js', 'TypeScript', 'Node.js', 'PostgreSQL', 'Docker'])
  })

  it('orders the groups by `_order`, not by name or by arrival', () => {
    const { groups } = groupSkills([
      skill('Git', tools),
      skill('Express', backend),
      skill('Sass', frontend),
    ])

    expect(groups.map((group) => group.category?.name)).toEqual(['Frontend', 'Backend', 'Outils'])
  })

  it('falls back to the category name, and puts a category without `_order` after the others', () => {
    const zeta = category(10, 'Zeta')
    const alpha = category(11, 'Alpha')
    const skills = [skill('z', zeta), skill('a', alpha), skill('s', frontend)]

    expect(groupSkills(skills).groups.map((group) => group.category?.name)).toEqual([
      'Frontend',
      'Alpha',
      'Zeta',
    ])
    expect(
      names(groupSkills(skills.map((item) => ({ ...item, featured: true }))).featured),
    ).toEqual(['s', 'a', 'z'])
  })
})

describe('groupSkills: no category', () => {
  it('gathers trashed, missing and unpopulated categories in one last group', () => {
    const { groups } = groupSkills([
      skill('Orphan', null),
      skill('Unset', undefined),
      skill('Unpopulated', 42),
      skill('Git', tools),
    ])

    expect(summary(groups)).toEqual([
      ['Outils', ['Git']],
      [null, ['Orphan', 'Unpopulated', 'Unset']],
    ])
    expect(groups.at(-1)!.category).toBeNull()
  })

  it('keeps that group last even when the categories have no `_order`', () => {
    const { groups } = groupSkills([skill('Orphan', null), skill('a', category(11, 'Alpha'))])

    expect(groups.map((group) => group.category?.name ?? null)).toEqual(['Alpha', null])
  })

  it('puts a featured skill without a category after the others', () => {
    const { featured, groups } = groupSkills([
      skill('Agile', null, true),
      skill('Docker', tools, true),
    ])

    expect(names(featured)).toEqual(['Docker', 'Agile'])
    expect(groups).toEqual([])
  })
})
