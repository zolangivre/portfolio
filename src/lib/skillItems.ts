import type { Project, Skill } from '@/payload-types'

import type { Locale } from './locale'
import { getImageSrc } from './media'
import { groupByCategory } from './skillGroups'

export type SkillProject = { href: string; id: number; title: string }

/** What the moving layouts need of a skill: they run in the browser. */
export type SkillItem = {
  category: string
  featured: boolean
  id: number
  invertLogo: boolean
  logo: string | null
  name: string
  /** The projects it was used in, in the site's order. */
  projects: SkillProject[]
}

/**
 * Skills and the technologies of projects are two lists in the CMS, typed by
 * hand: "Tailwind CSS" in one is "TailwindCSS" in the other, "Swift" is
 * "Swift (iOS)". They are matched on their letters and digits, without what's
 * in brackets. `+` and `#` count: C, C++ and C# aren't the same.
 */
export function technologyKey(name: string): string {
  return name
    .replace(/\([^)]*\)/g, '')
    .toLowerCase()
    .replace(/[^\p{L}\p{N}+#]/gu, '')
}

/** In the order of the categories, then of the names. */
export function toSkillItems(
  skills: Skill[],
  projects: Project[],
  { fallbackCategory, locale }: { fallbackCategory: string; locale: Locale },
): SkillItem[] {
  const projectsByTechnology = new Map<string, SkillProject[]>()

  for (const { id, slug, technologies, title } of projects) {
    const keys = (technologies ?? [])
      // An id is a technology that wasn't populated; null, one in the trash.
      .filter((technology) => technology !== null && typeof technology === 'object')
      .map(({ name }) => technologyKey(name))

    for (const key of new Set(keys)) {
      const project = { href: `/${locale}/projects/${slug}`, id, title }
      projectsByTechnology.set(key, [...(projectsByTechnology.get(key) ?? []), project])
    }
  }

  return groupByCategory(skills).flatMap(({ category, skills: own }) =>
    own.map((skill) => ({
      category: category?.name ?? fallbackCategory,
      featured: Boolean(skill.featured),
      id: skill.id,
      invertLogo: Boolean(skill.invertLogoInDarkMode),
      logo: getImageSrc(skill.logo),
      name: skill.name,
      projects: projectsByTechnology.get(technologyKey(skill.name)) ?? [],
    })),
  )
}
