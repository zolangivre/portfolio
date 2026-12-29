import { act, cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react'
import type { ReactNode } from 'react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

import { SkillsSection, type SkillsLayout } from '@/components/sections/SkillsSection'
import { getDictionary } from '@/lib/i18n/dictionary'
import type { Locale } from '@/lib/locale'
import type { Category, Project, Skill } from '@/payload-types'

/**
 * The layouts of the skills section an editor can pick. What moves is checked
 * through what it leads to (the caption, the top card): positions come from
 * layout, which jsdom doesn't do, so boxes have a made-up size here.
 */

vi.mock('@/components/ui/Reveal', () => ({
  Reveal: ({ children, className }: { children: ReactNode; className?: string }) => (
    <div className={className}>{children}</div>
  ),
}))
vi.mock('@/components/ui/RevealGroup', () => ({
  RevealGroup: ({ children, className }: { children: ReactNode; className?: string }) => (
    <div className={className}>{children}</div>
  ),
}))

const physics = vi.hoisted(() => ({ fails: false }))

vi.mock('matter-js', async (importOriginal) => {
  const original = await importOriginal<{ default: object }>()

  return {
    get default() {
      if (physics.fails) {
        throw new Error('offline')
      }

      return original.default
    },
  }
})

const category = (id: number, name: string) =>
  ({ _order: `a${id}`, group: 'tech', id, name, slug: name.toLowerCase() }) as Category

const frontend = category(1, 'Frontend')
const backend = category(2, 'Backend')

const skill = (id: number, name: string, of: Category, featured = false) =>
  ({ category: of, featured, id, logo: null, name }) as unknown as Skill

const skills = [
  skill(1, 'React', frontend, true),
  skill(2, 'Sass', frontend),
  skill(3, 'Node.js', backend, true),
  skill(4, 'Express', backend),
]

const project = (id: number, title: string, technologies: string[]) =>
  ({
    id,
    slug: title.toLowerCase(),
    technologies: technologies.map((name, index) => ({ id: index, name })),
    title,
  }) as unknown as Project

const projects = [project(10, 'Alpha', ['React', 'NodeJS']), project(11, 'Beta', ['React'])]

/** What the observers have yet to say: a browser never answers from within `observe`. */
const sightings = new Set<() => void>()

type Options = { layout?: SkillsLayout | null; locale?: Locale; skills?: Skill[] }

const mount = ({ layout, locale = 'fr', skills: own = skills }: Options = {}) => {
  render(
    <SkillsSection
      content={{ description: null, eyebrow: 'Compétences', title: 'Compétences' } as never}
      dictionary={getDictionary(locale)}
      layout={layout}
      locale={locale}
      projects={projects}
      skills={own}
    />,
  )
  act(() => sightings.forEach((tell) => tell()))
}

const caption = () => document.querySelector('.skill-caption')!
const names = (selector: string) =>
  [...document.querySelectorAll(selector)].map((el) => el.textContent)

beforeEach(() => {
  physics.fails = false
  sightings.clear()
  // Everything is on screen, and measured once.
  vi.stubGlobal(
    'IntersectionObserver',
    class {
      constructor(private callback: (entries: object[]) => void) {}
      disconnect() {}
      observe(target: Element) {
        sightings.add(() => this.callback([{ isIntersecting: true, target }]))
      }
      unobserve() {}
    },
  )
  vi.stubGlobal(
    'ResizeObserver',
    class {
      constructor(private callback: () => void) {}
      disconnect() {}
      observe() {
        this.callback()
      }
      unobserve() {}
    },
  )
  vi.stubGlobal('matchMedia', () => ({
    addEventListener: () => {},
    matches: false,
    removeEventListener: () => {},
  }))
  vi.spyOn(HTMLElement.prototype, 'clientWidth', 'get').mockReturnValue(800)
  vi.spyOn(HTMLElement.prototype, 'clientHeight', 'get').mockReturnValue(430)
  vi.spyOn(HTMLElement.prototype, 'offsetWidth', 'get').mockReturnValue(60)
  vi.spyOn(HTMLElement.prototype, 'getBoundingClientRect').mockReturnValue(
    new DOMRect(0, 0, 800, 430),
  )
  HTMLElement.prototype.setPointerCapture = () => {}
})

afterEach(() => {
  cleanup()
  vi.unstubAllGlobals()
  vi.restoreAllMocks()
})

describe('SkillsSection by default', () => {
  it.each([undefined, null, 'classic'] as const)(
    'keeps every skill as a tile under its category (layout: %s)',
    (layout) => {
      mount({ layout })

      expect(names('h3')).toEqual(['Frontend', 'Backend'])
      expect(names('.skills-grid .skill-group .skill-card')).toEqual([
        'React',
        'Sass',
        'Express',
        'Node.js',
      ])
      expect(document.querySelector('.skill-stage, .skill-chip, .skill-tiles')).toBeNull()
    },
  )
})

describe('SkillsSection with a moving layout', () => {
  it.each(['tatami', 'constellation', 'cards'] as const)(
    'lists the skills that are not featured as chips below (%s)',
    (layout) => {
      mount({ layout })

      expect(document.querySelectorAll('.skill-stage')).toHaveLength(1)
      expect(names('.skill-rows h3')).toEqual(['Frontend', 'Backend'])
      expect(within(document.querySelector('.skill-rows')!).getByText('Sass')).toBeTruthy()
      expect(within(document.querySelector('.skill-rows')!).queryByText('React')).toBeNull()
    },
  )

  it.each(['tatami', 'cards'] as const)(
    'comes with the still tiles that replace it under reduced motion (%s)',
    (layout) => {
      mount({ layout })

      expect(names('.skills-moving + .skills-still .skill-card')).toEqual(['React', 'Node.js'])
    },
  )

  it('says there is nothing yet, whatever the layout', () => {
    mount({ layout: 'tatami', skills: [] })

    expect(screen.getByText('Aucune compétence n’a encore été publiée.')).toBeTruthy()
    expect(document.querySelector('.skill-stage')).toBeNull()
  })
})

describe('tatami', () => {
  it('has a pebble for every skill, and names them to screen readers', () => {
    mount({ layout: 'tatami' })

    expect(document.querySelectorAll('.skill-pebble')).toHaveLength(4)
    expect(screen.getByText('React, Sass, Express, Node.js').classList).toContain('sr-only')
  })

  it('singles out the pebbles of a category', () => {
    mount({ layout: 'tatami' })

    const filter = within(screen.getByRole('group', { name: 'Choisir une catégorie' }))
    fireEvent.click(filter.getByRole('button', { name: 'Backend' }))

    expect(filter.getByRole('button', { name: 'Backend' }).getAttribute('aria-pressed')).toBe(
      'true',
    )
    expect(names('.skill-pebble[data-picked="true"]')).toEqual(['Express', 'Node.js'])

    fireEvent.click(filter.getByRole('button', { name: 'Tout' }))

    expect(document.querySelector('.skill-pebble[data-picked]')).toBeNull()
  })

  it('names the pebble that was grabbed, with links to its projects', async () => {
    mount({ layout: 'tatami' })
    expect(caption().textContent).toBe(getDictionary('fr').skills.tatamiHint)

    const pebble = document.querySelector('.skill-pebble[title="React"]')!

    // The physics load on their own time.
    await waitFor(() => {
      fireEvent.pointerDown(pebble, { button: 0, pointerId: 1 })
      fireEvent.pointerUp(pebble, { button: 0, pointerId: 1 })
      expect(caption().textContent).toBe('React · Utilisé dans Alpha, Beta')
    })
    expect(screen.getByRole('link', { name: 'Alpha' }).getAttribute('href')).toBe(
      '/fr/projects/alpha',
    )
  })

  it('gives way to the still tiles when the physics fail to load', async () => {
    physics.fails = true
    vi.spyOn(console, 'error').mockImplementation(() => {})
    mount({ layout: 'tatami' })

    await waitFor(() =>
      expect(document.querySelector('.skills-moving')!.hasAttribute('data-failed')).toBe(true),
    )
  })
})

describe('constellation', () => {
  it('shows the projects of a skill, and keeps it until it is clicked again', () => {
    mount({ layout: 'constellation' })

    const react = screen.getByRole('button', { name: 'React' })
    fireEvent.click(react)

    expect(react.getAttribute('aria-pressed')).toBe('true')
    expect(caption().textContent).toBe('React · Utilisé dans Alpha, Beta')
    expect(names('.skill-sky-project[data-lit="true"]')).toEqual(['Alpha', 'Beta'])
    expect(document.querySelectorAll('.skill-sky-links path')).toHaveLength(2)

    fireEvent.click(react)

    expect(react.getAttribute('aria-pressed')).toBe('false')
    expect(caption().textContent).toBe(getDictionary('fr').skills.constellationHint)
    expect(document.querySelector('.skill-sky-links')).toBeNull()
  })

  it('shows the skills of a project, with a link to it', () => {
    mount({ layout: 'constellation', locale: 'en' })

    fireEvent.click(screen.getByRole('button', { name: 'Alpha' }))

    // "NodeJS" on the project is "Node.js" among the skills.
    expect(names('.skill-bubble[data-lit="true"]')).toEqual(['React', 'Node.js'])
    expect(caption().textContent).toBe('Alpha · React, Node.js')
    expect(screen.getByRole('link', { name: 'Alpha' }).getAttribute('href')).toBe(
      '/en/projects/alpha',
    )
  })

  it('gives the category of a skill no project uses, and skips it on Tab', () => {
    mount({ layout: 'constellation' })

    const sass = screen.getByRole('button', { name: 'Sass' })
    fireEvent.click(sass)

    expect(caption().textContent).toBe('Sass · Frontend')
    expect(sass.tabIndex).toBe(-1)
    expect(screen.getByRole('button', { name: 'React' }).tabIndex).toBe(0)
  })
})

describe('cards', () => {
  const top = () => document.querySelector('.skill-playing-card[data-top="true"] h4')!.textContent
  const settle = () => act(() => new Promise<void>((resolve) => setTimeout(resolve, 260)))

  it('has a card per featured skill, with where it was used', () => {
    mount({ layout: 'cards' })

    expect(names('.skill-playing-card h4')).toEqual(['React', 'Node.js'])
    expect(names('.skill-playing-card p')).toEqual([
      'Utilisé dans Alpha, Beta',
      'Utilisé dans Alpha',
    ])
  })

  it('gives its initial to a card without a logo', () => {
    mount({ layout: 'cards' })

    expect(names('.skill-playing-card-art')).toEqual(['R', 'N'])
  })

  it('goes through them with the buttons, both ways', async () => {
    mount({ layout: 'cards' })
    expect(top()).toBe('React')
    expect(screen.getByText('1 / 2')).toBeTruthy()

    fireEvent.click(screen.getByRole('button', { name: 'Carte suivante' }))
    await settle()

    expect(top()).toBe('Node.js')
    expect(screen.getByText('2 / 2')).toBeTruthy()
    expect(screen.getByText('Node.js. Utilisé dans Alpha')).toBeTruthy()

    fireEvent.click(screen.getByRole('button', { name: 'Carte précédente' }))
    await settle()

    expect(top()).toBe('React')
  })

  it('sends the top card under the others once dragged far enough, not before', async () => {
    mount({ layout: 'cards' })

    const drag = async (by: number) => {
      const card = document.querySelector('.skill-playing-card[data-top="true"]')!
      fireEvent.pointerDown(card, { button: 0, clientX: 300, pointerId: 1 })
      // Held still before letting go: the distance counts, not the speed.
      fireEvent.pointerMove(card, { clientX: 300 + by, pointerId: 1 })
      await new Promise((resolve) => setTimeout(resolve, 100))
      fireEvent.pointerMove(card, { clientX: 300 + by, pointerId: 1 })
      fireEvent.pointerUp(card, { clientX: 300 + by, pointerId: 1 })
      await settle()
    }

    await drag(40)
    expect(top()).toBe('React')

    await drag(140)
    expect(top()).toBe('Node.js')
  })

  it('falls back to the plain list when no skill is featured', () => {
    mount({ layout: 'cards', skills: skills.map((own) => ({ ...own, featured: false })) })

    expect(document.querySelector('.skill-stage')).toBeNull()
    expect(names('.skill-rows h3')).toEqual(['Frontend', 'Backend'])
  })
})
