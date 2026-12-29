import { cleanup, render, screen } from '@testing-library/react'
import type { ReactNode } from 'react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

import { ContactSection } from '@/components/sections/ContactSection'
import { getDictionary } from '@/lib/i18n/dictionary'
import type { Locale } from '@/lib/locale'
import type { Contact, Hero, Media, Setting } from '@/payload-types'

// The form posts to a server action: not under test here, only its presence.
vi.mock('@/lib/actions/contact', () => ({ submitContactForm: vi.fn() }))
vi.mock('@/components/ui/Reveal', () => ({
  Reveal: ({ children, className }: { children: ReactNode; className?: string }) => (
    <div className={className}>{children}</div>
  ),
}))

const dictionary = getDictionary('fr')

// Loose on purpose: a CMS document with only what the card reads.
type HeroData = {
  availability?: { enabled?: boolean; label?: string | null }
  resumeCta?: { label?: string | null; file?: Partial<Media> | number | null }
}

const mount = (
  settings: Partial<Setting> | null,
  {
    city,
    hero = null,
    locale = 'fr',
  }: { city?: string | null; hero?: HeroData | null; locale?: Locale } = {},
) =>
  render(
    <ContactSection
      contact={city === undefined ? null : ({ location: city } as unknown as Contact)}
      dictionary={getDictionary(locale)}
      hero={hero as unknown as Hero | null}
      settings={settings as Setting | null}
    />,
  )

beforeEach(() => {
  vi.stubGlobal(
    'ResizeObserver',
    class {
      disconnect() {}
      observe() {}
      unobserve() {}
    },
  )
})

afterEach(() => {
  cleanup()
  vi.unstubAllGlobals()
})

describe('ContactSection reach-out card', () => {
  it('is left out without an email and without social links, the form stays', () => {
    mount({ contactEmail: null, socialLinks: [] })

    expect(screen.queryByText(dictionary.contact.reachOut)).toBeNull()
    expect(screen.getByLabelText(dictionary.contact.formNameLabel)).toBeTruthy()
    expect(screen.getByRole('button', { name: dictionary.contact.submitLabel })).toBeTruthy()
  })

  it('is left out when there are no settings at all', () => {
    mount(null)

    expect(screen.queryByText(dictionary.contact.reachOut)).toBeNull()
    expect(screen.getByLabelText(dictionary.contact.formMessageLabel)).toBeTruthy()
  })

  it('is there with an email only', () => {
    mount({ contactEmail: 'hello@example.com', socialLinks: [] })

    expect(screen.getByText(dictionary.contact.reachOut)).toBeTruthy()
    expect(screen.getByRole('link', { name: 'hello@example.com' })).toBeTruthy()
    expect(screen.getByLabelText(dictionary.contact.formNameLabel)).toBeTruthy()
  })

  it('is there with a single social link and no email', () => {
    mount({
      contactEmail: null,
      socialLinks: [{ id: 'a', platform: 'github', url: 'https://github.com/someone' }],
    })

    expect(screen.getByText(dictionary.contact.reachOut)).toBeTruthy()
    expect(screen.getByRole('link', { name: /github/i })).toBeTruthy()
  })
})

const city = 'Montpellier, mobile en France et à l’étranger'
const availabilityLabel = 'Disponible pour un CDI dès janvier 2027'

const cv: Partial<Media> = {
  id: 7,
  mimeType: 'application/pdf',
  url: 'https://media.test/cv.pdf',
}

const fullHero: HeroData = {
  availability: { enabled: true, label: availabilityLabel },
  resumeCta: { file: cv, label: 'Télécharger le CV' },
}

const reachOut = () => screen.queryByText(dictionary.contact.reachOut)

const cvLink = () => screen.queryByRole('link', { name: 'Télécharger le CV' })

/** The closest element around the city that also holds its hidden label. */
const locationRow = (value: string, label: string) => {
  let row: HTMLElement | null = screen.getByText(value, { exact: false })

  while (row && !row.textContent?.includes(label)) {
    row = row.parentElement
  }

  return row
}

const follows = (first: Node, second: Node) =>
  Boolean(first.compareDocumentPosition(second) & Node.DOCUMENT_POSITION_FOLLOWING)

describe('ContactSection availability, city and CV', () => {
  it('shows all three', () => {
    mount({ contactEmail: 'hello@example.com' }, { city, hero: fullHero })

    expect(screen.getByText(availabilityLabel)).toBeTruthy()
    expect(screen.getByText(city, { exact: false })).toBeTruthy()
    expect(cvLink()?.getAttribute('href')).toContain('https://media.test/cv.pdf')
    expect(cvLink()?.hasAttribute('download')).toBe(true)
  })

  it('puts them after the email and networks: badge, then city, then CV', () => {
    mount(
      {
        contactEmail: 'hello@example.com',
        socialLinks: [{ id: 'a', platform: 'github', url: 'https://github.com/someone' }],
      },
      { city, hero: fullHero },
    )

    const inOrder = [
      screen.getByRole('link', { name: /github/i }),
      screen.getByText(availabilityLabel),
      screen.getByText(city, { exact: false }),
      screen.getByRole('link', { name: 'Télécharger le CV' }),
    ]

    inOrder.slice(1).forEach((element, index) => {
      expect(follows(inOrder[index]!, element)).toBe(true)
    })
  })

  it.each([
    ['fr', 'Localisation'],
    ['en', 'Location'],
  ] as const)('%s: names the city for screen readers and hides its pin', (locale, label) => {
    mount(null, { city, locale })

    const hidden = screen.getByText(new RegExp(`^\\s*${label}\\b`))

    expect(hidden.classList.contains('sr-only')).toBe(true)

    const icon = locationRow(city, label)?.querySelector('svg')

    expect(icon?.getAttribute('aria-hidden')).toBe('true')
    expect(icon?.outerHTML).toContain('currentColor')
  })

  it.each<[string, { city?: string; hero?: HeroData }, string]>([
    ['the city', { city }, city],
    [
      'the availability',
      { hero: { availability: { enabled: true, label: availabilityLabel } } },
      availabilityLabel,
    ],
    ['the CV', { hero: { resumeCta: fullHero.resumeCta } }, 'Télécharger le CV'],
  ])('is there with %s only', (_, props, text) => {
    mount({ contactEmail: null, socialLinks: [] }, props)

    expect(reachOut()).not.toBeNull()
    expect(screen.getByText(text)).toBeTruthy()
    expect(screen.getByLabelText(dictionary.contact.formNameLabel)).toBeTruthy()
  })

  it('leaves the badge out when it is switched off, even with a text', () => {
    mount(null, {
      city,
      hero: { ...fullHero, availability: { enabled: false, label: availabilityLabel } },
    })

    expect(screen.queryByText(availabilityLabel)).toBeNull()
    // The rest of the card is still there.
    expect(screen.getByText(city, { exact: false })).toBeTruthy()
    expect(cvLink()).not.toBeNull()
  })

  it.each<[string, HeroData['resumeCta']]>([
    ['there is no file', { file: null, label: 'Télécharger le CV' }],
    ['the file is not populated', { file: 7, label: 'Télécharger le CV' }],
    ['the button has no label', { file: cv, label: '' }],
  ])('leaves the CV out when %s', (_, resumeCta) => {
    mount(null, { city, hero: { resumeCta } })

    expect(screen.getByText(city, { exact: false })).toBeTruthy()
    // The form has no link of its own, and there is no email or network.
    expect(screen.queryByRole('link')).toBeNull()
  })

  it('is still left out when none of the three is filled in', () => {
    mount(
      { contactEmail: null, socialLinks: [] },
      {
        city: '',
        hero: {
          availability: { enabled: false, label: availabilityLabel },
          resumeCta: { file: null, label: 'Télécharger le CV' },
        },
      },
    )

    expect(reachOut()).toBeNull()
  })
})
