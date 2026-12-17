import { within } from '@testing-library/react'
import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it } from 'vitest'

import { DeviceMockup } from '@/components/ui/DeviceMockup'
import { ProjectLogo } from '@/components/ui/ProjectLogo'
import { HeroSection } from '@/components/sections/HeroSection'
import type { Hero, Media, Setting } from '@/payload-types'

/**
 * The hero is read from the server HTML: it has to be visible and complete
 * before any JavaScript runs (plan 010). So everything here renders to a
 * string and looks at the markup the browser would first receive.
 */

const media = (name: string, extra: Partial<Media> = {}) =>
  ({
    alt: '',
    createdAt: '2026-01-01T00:00:00.000Z',
    height: 1000,
    id: 1,
    mimeType: 'image/webp',
    updatedAt: '2026-01-01T00:00:00.000Z',
    url: `https://media.test/${name}.webp`,
    width: 800,
    ...extra,
  }) as Media

const settings = { name: 'Nom du site', photo: media('photo') } as unknown as Setting

const hero = (title: string) =>
  ({
    availability: { enabled: true, label: 'Disponible' },
    description: null,
    eyebrow: 'Développeur full-stack',
    highlights: [{ value: 'Cinq ans' }, { value: 'Paris' }],
    primaryCta: { href: '#projects', label: 'Voir les projets' },
    secondaryCta: { href: '#contact', label: 'Me contacter' },
    title,
  }) as unknown as Hero

const mount = (html: string) => {
  const container = document.createElement('div')

  container.innerHTML = html

  return container
}

const renderHero = (title = 'Zolan Givre', withSettings: Setting | null = settings) =>
  renderToStaticMarkup(
    <HeroSection fallbackTitle="Repli" hero={hero(title)} settings={withSettings} />,
  )

describe('HeroSection server HTML', () => {
  it('has no inline opacity:0 anywhere, so nothing waits for hydration to show', () => {
    expect(renderHero()).not.toMatch(/opacity\s*:\s*0(?![\d.])/)
  })

  it('names the h1 after the title', () => {
    const container = mount(renderHero('Zolan Givre'))

    expect(within(container).getByRole('heading', { level: 1, name: 'Zolan Givre' })).toBeDefined()
  })

  it('has the title once in the h1 text, not a ghost copy next to the typed one', () => {
    const container = mount(renderHero('Zolan Givre'))
    const heading = container.querySelector('h1')!

    expect(heading.textContent).toBe('Zolan Givre')
  })

  it('keeps the visual content of the h1 hidden from assistive technology', () => {
    const heading = mount(renderHero()).querySelector('h1')!

    expect(heading.querySelectorAll('[aria-hidden="true"]').length).toBeGreaterThan(0)
    expect(heading.querySelector('[aria-hidden="true"]')!.textContent).toBe(heading.textContent)
  })

  describe('letters', () => {
    const leaves = (heading: Element) =>
      [...heading.querySelectorAll('*')]
        .filter((element) => element.children.length === 0 && (element.textContent ?? '') !== '')
        .map((element) => element.textContent!)

    const graphemes = (text: string) =>
      [...new Intl.Segmenter(undefined, { granularity: 'grapheme' }).segment(text)].map(
        (part) => part.segment,
      )

    const family = '👨\u200D👩\u200D👧'
    const accented = 'e\u0301'
    const title = `Zol${accented}n ${family} Givre`

    it('puts each letter in its own element', () => {
      const heading = mount(renderHero('Zolan')).querySelector('h1')!

      expect(leaves(heading)).toEqual(['Z', 'o', 'l', 'a', 'n'])
    })

    it('does not split an emoji ZWJ sequence across elements', () => {
      const found = leaves(mount(renderHero(title)).querySelector('h1')!)

      expect(found).toContain(family)
      expect(found.filter((text) => text.includes('\u200D'))).toEqual([family])
    })

    it('does not separate a letter from its combining accent', () => {
      const found = leaves(mount(renderHero(title)).querySelector('h1')!)

      expect(found).toContain(accented)
      expect(found.filter((text) => text.includes('\u0301'))).toEqual([accented])
    })

    it('gives one element per non-space grapheme and loses none of the text', () => {
      const heading = mount(renderHero(title)).querySelector('h1')!
      const expected = graphemes(title).filter((part) => part.trim() !== '')
      const found = leaves(heading).filter((text) => text.trim() !== '')

      expect(found).toEqual(expected)
      expect(heading.textContent).toBe(title)
    })
  })

  describe('photo', () => {
    const photo = (html: string) => mount(html).querySelector('.hero-photo img')!

    it('loads eagerly', () => {
      expect(photo(renderHero()).getAttribute('loading')).toBe('eager')
    })

    it('is fetched with high priority', () => {
      expect(photo(renderHero()).getAttribute('fetchpriority')).toBe('high')
    })

    it('is absent when settings carry no photo, and the title stays', () => {
      const html = renderHero('Zolan Givre', { name: 'Nom du site' } as Setting)

      expect(mount(html).querySelector('.hero-photo')).toBeNull()
      expect(
        within(mount(html)).getByRole('heading', { level: 1, name: 'Zolan Givre' }),
      ).toBeDefined()
    })
  })
})

const labels = {
  pause: 'Pause',
  play: 'Lecture',
} as never

const imageByName = (container: HTMLElement, name: string) =>
  container.querySelector(`img[src*="${name}"]`)!

describe('DeviceMockup eager', () => {
  const mockup = (eager?: boolean) =>
    mount(
      renderToStaticMarkup(
        <DeviceMockup
          fallbackAlt="Capture"
          frame="desktop"
          image={{ relationTo: 'media', value: media('light') }}
          imageDark={{ relationTo: 'media', value: media('dark', { id: 2 }) }}
          videoLabels={labels}
          eager={eager}
        />,
      ),
    )

  it('loads the light image eagerly with high priority and leaves its dark twin lazy', () => {
    const container = mockup(true)
    const light = imageByName(container, 'light')
    const dark = imageByName(container, 'dark')

    expect(light.getAttribute('loading')).toBe('eager')
    expect(light.getAttribute('fetchpriority')).toBe('high')
    expect(dark.getAttribute('loading')).toBe('lazy')
    expect(dark.getAttribute('fetchpriority')).not.toBe('high')
  })

  it('keeps both images lazy by default', () => {
    const container = mockup()

    expect(imageByName(container, 'light').getAttribute('loading')).toBe('lazy')
    expect(imageByName(container, 'dark').getAttribute('loading')).toBe('lazy')
    expect(imageByName(container, 'light').getAttribute('fetchpriority')).not.toBe('high')
  })
})

describe('ProjectLogo eager', () => {
  const logo = (eager?: boolean) =>
    mount(
      renderToStaticMarkup(
        <ProjectLogo
          className="h-8"
          image={media('light')}
          imageDark={media('dark', { id: 2 })}
          size={32}
          eager={eager}
        />,
      ),
    )

  it('loads the light logo eagerly and leaves the dark twin lazy', () => {
    const container = logo(true)

    expect(imageByName(container, 'light').getAttribute('loading')).toBe('eager')
    expect(imageByName(container, 'dark').getAttribute('loading')).toBe('lazy')
  })

  it('sets no fetchpriority', () => {
    const container = logo(true)

    expect(imageByName(container, 'light').getAttribute('fetchpriority')).toBeNull()
  })

  it('is lazy by default, as in the cards', () => {
    const container = logo()

    expect(imageByName(container, 'light').getAttribute('loading')).toBe('lazy')
    expect(imageByName(container, 'dark').getAttribute('loading')).toBe('lazy')
  })
})
