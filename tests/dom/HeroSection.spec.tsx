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

    describe('responsive variants', () => {
      const variant = (width: number) => ({
        filename: `photo-w${width}.webp`,
        url: `https://media.test/photo-w${width}.webp`,
        width,
      })
      const withVariants = {
        name: 'Nom du site',
        photo: media('photo', {
          height: 2880,
          sizes: { w1440: variant(1440), w480: variant(480), w960: variant(960) },
          width: 1920,
        }),
      } as unknown as Setting
      const withoutVariants = {
        name: 'Nom du site',
        photo: media('photo', { height: 2880, width: 1920 }),
      } as unknown as Setting

      /** srcSet entries as [url, descriptor]. */
      const entries = (html: string) =>
        (photo(html).getAttribute('srcset') ?? '')
          .split(',')
          .map((entry) => entry.trim().split(/\s+/) as [string, string])
          .filter(([url]) => url)

      it('lists the three variants in the srcSet', () => {
        const urls = entries(renderHero('Zolan Givre', withVariants)).map(([url]) => url)

        expect(urls).toContain('https://media.test/photo-w480.webp')
        expect(urls).toContain('https://media.test/photo-w960.webp')
        expect(urls).toContain('https://media.test/photo-w1440.webp')
      })

      it('ends on the main file for the widest candidate', () => {
        const widest = entries(renderHero('Zolan Givre', withVariants)).find(
          ([, descriptor]) => descriptor === '1920w',
        )

        expect(widest?.[0]).toBe('https://media.test/photo.webp')
      })

      it('serves each width from the smallest variant that covers it', () => {
        const byWidth = Object.fromEntries(
          entries(renderHero('Zolan Givre', withVariants)).map(([url, w]) => [w, url]),
        )

        // No candidate below 480w: there is no smaller file to point at.
        expect(Object.keys(byWidth)).toEqual(['480w', '960w', '1440w', '1920w'])
        expect(byWidth['480w']).toBe('https://media.test/photo-w480.webp')
        expect(byWidth['960w']).toBe('https://media.test/photo-w960.webp')
        expect(byWidth['1440w']).toBe('https://media.test/photo-w1440.webp')
      })

      it('never goes through the image optimizer', () => {
        expect(renderHero('Zolan Givre', withVariants)).not.toContain('/_next/image')
      })

      it('points nowhere near a variant when the photo has none', () => {
        const html = renderHero('Zolan Givre', withoutVariants)
        const srcset = photo(html).getAttribute('srcset') ?? ''

        expect(srcset).not.toMatch(/-w\d+\.webp/)
        expect(photo(html).getAttribute('src')).toBe('https://media.test/photo.webp')
        expect(html).not.toContain('/_next/image')
      })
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

describe('DeviceMockup poster', () => {
  const sized = (width: number) => ({
    filename: `poster-w${width}.webp`,
    url: `https://media.test/poster-w${width}.webp`,
    width,
  })
  const clip = {
    alt: 'Démo',
    createdAt: '2026-01-01T00:00:00.000Z',
    id: 5,
    mimeType: 'video/mp4',
    poster: media('poster', {
      height: 1080,
      id: 6,
      sizes: { w1440: sized(1440), w480: sized(480), w960: sized(960) },
      width: 1920,
    }),
    updatedAt: '2026-01-01T00:00:00.000Z',
    url: 'https://media.test/demo.mp4',
  }
  const mockup = (variant: 'card' | 'page') =>
    mount(
      renderToStaticMarkup(
        <DeviceMockup
          fallbackAlt="Capture"
          frame="desktop"
          image={{ relationTo: 'videos', value: clip as never }}
          variant={variant}
          videoLabels={labels}
        />,
      ),
    ).querySelector('video')!

  it('hands the page player the 1440 poster', () => {
    expect(mockup('page').getAttribute('poster')).toBe('https://media.test/poster-w1440.webp')
  })

  it('hands the card player the 960 poster', () => {
    expect(mockup('card').getAttribute('poster')).toBe('https://media.test/poster-w960.webp')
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
