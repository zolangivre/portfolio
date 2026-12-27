import { cleanup, render, screen, within } from '@testing-library/react'
import type { ReactNode } from 'react'
import { afterEach, describe, expect, it, vi } from 'vitest'

import { SkillsSection } from '@/components/sections/SkillsSection'
import { getDictionary } from '@/lib/i18n/dictionary'
import { textToLexicalParagraphs } from '@/lib/richText'
import type { Locale } from '@/lib/locale'
import type { Category, Skill } from '@/payload-types'

/**
 * The skills section in its `featured` layout (plan 027): the featured skills as large tiles under
 * their own heading, the rest as chips by category, none shown twice. The two
 * are told apart by the size of the logo (32px against 14px) and by where
 * they sit; the layout itself is CSS, which jsdom doesn't apply. The other
 * layouts are in SkillsLayouts.spec.tsx.
 */

// Scroll-driven decoration, not under test.
vi.mock('@/components/ui/Reveal', () => ({
  Reveal: ({ children }: { children: ReactNode }) => <>{children}</>,
}))
vi.mock('@/components/ui/RevealGroup', () => ({
  RevealGroup: ({ children, className }: { children: ReactNode; className?: string }) => (
    <div className={className}>{children}</div>
  ),
}))

const category = (id: number, name: string, order: string) =>
  ({ _order: order, group: 'tech', id, name, slug: name.toLowerCase() }) as Category

const frontend = category(1, 'Frontend', 'a0')
const backend = category(2, 'Backend', 'a1')
const tools = category(3, 'Outils', 'a2')

const logo = {
  alt: 'Logo',
  height: 64,
  id: 7,
  mimeType: 'image/png',
  updatedAt: '2026-01-01T00:00:00.000Z',
  url: '/api/media/file/logo.png',
  width: 64,
}

let nextId = 0

const skill = (name: string, of: Category, extra: Record<string, unknown> = {}) =>
  ({ category: of, featured: false, id: ++nextId, logo, name, ...extra }) as unknown as Skill

const star = (name: string, of: Category, extra: Record<string, unknown> = {}) =>
  skill(name, of, { featured: true, ...extra })

const section = (skills: Skill[], locale: Locale = 'fr') => (
  <SkillsSection
    content={{
      description: textToLexicalParagraphs('Description'),
      eyebrow: 'Compétences',
      title: 'Compétences',
    }}
    dictionary={getDictionary(locale)}
    layout="featured"
    locale={locale}
    projects={[]}
    skills={skills}
  />
)

const mount = (skills: Skill[], locale?: Locale) => render(section(skills, locale))

const FEATURED = 'Mes technos principales'

const h3 = (name: string) => screen.getByRole('heading', { level: 3, name })
const queryH3 = (name: string) => screen.queryByRole('heading', { level: 3, name })
const h3Texts = () =>
  screen.queryAllByRole('heading', { level: 3 }).map((heading) => heading.textContent)

const isBefore = (first: Node, second: Node) =>
  Boolean(first.compareDocumentPosition(second) & Node.DOCUMENT_POSITION_FOLLOWING)

/** The logo next to a skill's name: the nearest image around the text. */
const logoOf = (name: string) => {
  let node: HTMLElement | null = screen.getByText(name)

  while (node && !node.querySelector('img')) {
    node = node.parentElement
  }

  return node!.querySelector('img')!
}

const logoSize = (name: string) => [
  logoOf(name).getAttribute('width'),
  logoOf(name).getAttribute('height'),
]

afterEach(cleanup)

describe('SkillsSection featured skills', () => {
  it('shows the heading only once a skill is featured', () => {
    const react = skill('React', frontend)
    const express = skill('Express', backend)
    const { rerender } = mount([react, express])

    expect(queryH3(FEATURED)).toBeNull()
    expect(h3Texts()).toEqual(['Frontend', 'Backend'])
    expect(logoSize('React')).toEqual(['14', '14'])

    rerender(section([{ ...react, featured: true }, express]))

    expect(h3Texts()).toEqual([FEATURED, 'Backend'])
  })

  it.each([
    ['fr', 'Mes technos principales'],
    ['en', 'My main stack'],
  ] as const)('names the heading in %s', (locale, title) => {
    mount([star('React', frontend), skill('Express', backend)], locale)

    expect(h3(title)).toBeTruthy()
  })

  it('puts them first as large tiles, and the rest as small chips under their category', () => {
    mount([skill('Sass', frontend), star('Node.js', backend), skill('Express', backend)])

    const tile = screen.getByText('Node.js')

    expect(isBefore(h3(FEATURED), tile)).toBe(true)
    expect(isBefore(tile, h3('Frontend'))).toBe(true)
    expect(logoSize('Node.js')).toEqual(['32', '32'])

    expect(isBefore(h3('Frontend'), screen.getByText('Sass'))).toBe(true)
    expect(isBefore(screen.getByText('Sass'), h3('Backend'))).toBe(true)
    expect(isBefore(h3('Backend'), screen.getByText('Express'))).toBe(true)
    expect(logoSize('Sass')).toEqual(['14', '14'])
    expect(logoSize('Express')).toEqual(['14', '14'])
  })

  it('never shows a skill twice', () => {
    const skills = [
      star('React', frontend),
      skill('Sass', frontend),
      star('Node.js', backend),
      skill('Express', backend),
      skill('Git', tools),
    ]

    mount(skills)

    expect(h3(FEATURED)).toBeTruthy()
    for (const { name } of skills) {
      expect(screen.getAllByText(name), name).toHaveLength(1)
    }
  })

  it('orders them by category, then by name', () => {
    mount([
      star('Docker', tools),
      star('Node.js', backend),
      star('TypeScript', frontend),
      star('Next.js', frontend),
    ])

    const tiles = ['Next.js', 'TypeScript', 'Node.js', 'Docker'].map((name) =>
      screen.getByText(name),
    )

    expect(isBefore(h3(FEATURED), tiles[0]!)).toBe(true)
    tiles.slice(1).forEach((tile, index) => expect(isBefore(tiles[index]!, tile)).toBe(true))
  })

  it('shows all of them when there are more than 8', () => {
    const many = Array.from({ length: 11 }, (_, index) =>
      star(`Techno ${String(index).padStart(2, '0')}`, frontend),
    )

    mount([...many, skill('Express', backend)])

    for (const { name } of many) {
      expect(isBefore(h3(FEATURED), screen.getByText(name)), name).toBe(true)
      expect(isBefore(screen.getByText(name), h3('Backend')), name).toBe(true)
      expect(logoSize(name), name).toEqual(['32', '32'])
    }
  })

  it('shows only them, with no category nor dots, when every skill is featured', () => {
    mount([star('React', frontend), star('Node.js', backend), star('Git', tools)])

    expect(h3Texts()).toEqual([FEATURED])
    for (const name of ['React', 'Node.js', 'Git']) {
      expect(screen.getAllByText(name), name).toHaveLength(1)
    }
    expect(screen.queryByRole('group', { name: 'Aller à une catégorie' })).toBeNull()
    expect(screen.queryByRole('button')).toBeNull()
    expect(screen.queryByText('Aucune compétence n’a encore été publiée.')).toBeNull()
  })
})

describe('SkillsSection remaining categories', () => {
  it('drops a category emptied by its featured skills, its phone dot included', () => {
    mount([
      star('React', frontend),
      star('Next.js', frontend),
      skill('Express', backend),
      skill('Git', tools),
    ])

    expect(queryH3('Frontend')).toBeNull()
    expect(h3Texts()).toEqual([FEATURED, 'Backend', 'Outils'])

    const dots = within(screen.getByRole('group', { name: 'Aller à une catégorie' }))

    expect(dots.getAllByRole('button').map((dot) => dot.getAttribute('aria-label'))).toEqual([
      'Backend',
      'Outils',
    ])
  })
})

describe('SkillsSection chips', () => {
  it.each([
    ['fr', '(ouvre un nouvel onglet)'],
    ['en', '(opens in a new tab)'],
  ] as const)('is a link opening a new tab when the skill has a URL (%s)', (locale, suffix) => {
    mount([skill('Sass', frontend, { url: 'https://sass-lang.com' })], locale)

    // jsdom drops the space between the name and the suffix.
    const link = screen.getByRole('link', {
      name: (name) => name.startsWith('Sass') && name.slice(4).trim() === suffix,
    })

    expect(link.getAttribute('href')).toBe('https://sass-lang.com')
    expect(link.getAttribute('target')).toBe('_blank')
    expect(link.getAttribute('rel')).toContain('noreferrer')
    expect(within(link).getByText(suffix).classList.contains('sr-only')).toBe(true)
    expect(logoSize('Sass')).toEqual(['14', '14'])
  })

  it.each([
    ['null', null],
    ['an empty string', ''],
  ])('is not a link when the URL is %s', (_, url) => {
    mount([skill('Sass', frontend, { url })])

    expect(logoSize('Sass')).toEqual(['14', '14'])
    expect(screen.queryByRole('link')).toBeNull()
    expect(screen.queryByText('(ouvre un nouvel onglet)')).toBeNull()
  })

  it('has a decorative logo, inverted in dark mode only when asked', () => {
    mount([skill('Sass', frontend), skill('Vite', frontend, { invertLogoInDarkMode: true })])

    expect(logoSize('Sass')).toEqual(['14', '14'])
    expect(logoOf('Sass').getAttribute('alt')).toBe('')
    expect(logoOf('Sass').classList.contains('dark:invert')).toBe(false)
    expect(logoOf('Vite').classList.contains('dark:invert')).toBe(true)
  })
})

describe('SkillsSection empty state', () => {
  it('says so, with no featured heading and no category', () => {
    mount([])

    expect(screen.getByText('Aucune compétence n’a encore été publiée.')).toBeTruthy()
    expect(screen.queryAllByRole('heading', { level: 3 })).toHaveLength(0)
  })
})
