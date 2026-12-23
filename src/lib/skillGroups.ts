import type { Category, Skill } from '@/payload-types'

import { compareOrderKeys } from './order'

export type SkillGroup = {
  /** `null` gathers the skills whose category is in the trash. */
  category: Category | null
  skills: Skill[]
}

function compareCategories(a: Category | null, b: Category | null): number {
  if (!a || !b) {
    return Number(!a) - Number(!b)
  }

  return compareOrderKeys(a._order, b._order) || a.name.localeCompare(b.name)
}

/**
 * Splits the skills between the featured ones, shown first, and the others by
 * category. Both follow the order of the categories, then the names. A
 * category left with nothing but featured skills has no group.
 */
export function groupSkills(skills: Skill[]): { featured: Skill[]; groups: SkillGroup[] } {
  const groupsById = new Map<number | null, SkillGroup>()

  for (const skill of skills) {
    const category = typeof skill.category === 'object' ? skill.category : null
    const key = category?.id ?? null
    const group = groupsById.get(key) ?? { category, skills: [] }
    group.skills.push(skill)
    groupsById.set(key, group)
  }

  const sorted = Array.from(groupsById.values())
    .sort((a, b) => compareCategories(a.category, b.category))
    .map(({ category, skills: own }) => ({
      category,
      skills: own.sort((a, b) => a.name.localeCompare(b.name)),
    }))

  return {
    featured: sorted.flatMap(({ skills: own }) => own.filter(({ featured }) => featured)),
    groups: sorted
      .map(({ category, skills: own }) => ({
        category,
        skills: own.filter(({ featured }) => !featured),
      }))
      .filter(({ skills: own }) => own.length > 0),
  }
}
