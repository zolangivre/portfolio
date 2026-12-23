import { cleanup, render, screen, within } from '@testing-library/react'
import { afterEach, describe, expect, it } from 'vitest'

import { ExperienceProducts } from '@/components/ui/ExperienceProducts'
import { getDictionary } from '@/lib/i18n/dictionary'
import type { Locale } from '@/lib/locale'
import type { Experience } from '@/payload-types'

/**
 * The products an experience was spent on (plan 026), listed under the
 * company: name, one-line summary, logo or initial, and only the store and
 * website links that are filled in.
 */

type Products = Experience['products']

const logo = {
  alt: 'Logo de Praatje',
  createdAt: '2026-01-01T00:00:00.000Z',
  height: 88,
  id: 7,
  mimeType: 'image/png',
  updatedAt: '2026-01-01T00:00:00.000Z',
  url: '/api/media/file/praatje.png',
  width: 88,
}

const mesh = {
  id: 'mesh',
  name: 'Mesh',
  summary: 'Plateforme B2B pour le commerce des produits de la mer',
}

const praatje = {
  appStore: 'https://apps.apple.com/app/praatje',
  googlePlay: 'https://play.google.com/store/apps/details?id=praatje',
  id: 'praatje',
  logo,
  name: 'Praatje',
  summary: 'App mobile qui favorise les échanges',
  website: 'https://praatje.example.com',
}

const mount = (products: unknown, locale: Locale = 'fr') =>
  render(<ExperienceProducts dictionary={getDictionary(locale)} products={products as Products} />)

const tile = (name: string) =>
  screen.getByRole('heading', { level: 4, name }).closest('li') as HTMLElement

afterEach(cleanup)

describe('ExperienceProducts list', () => {
  it.each([
    ['fr', 'Produits sur lesquels j’ai travaillé'],
    ['en', 'Products I worked on'],
  ] as const)('is a list named in %s', (locale, label) => {
    mount([mesh, praatje], locale)

    const list = screen.getByRole('list', { name: label })

    expect(within(list).getAllByRole('listitem')).toHaveLength(2)
  })

  it('shows each product name as an h4, with its summary, in the order given', () => {
    mount([mesh, praatje])

    expect(
      screen.getAllByRole('heading', { level: 4 }).map((heading) => heading.textContent),
    ).toEqual(['Mesh', 'Praatje'])
    expect(within(tile('Mesh')).getByText(mesh.summary)).toBeTruthy()
    expect(within(tile('Praatje')).getByText(praatje.summary)).toBeTruthy()
  })

  it.each([
    ['an empty list', []],
    ['null', null],
    ['undefined', undefined],
  ])('renders nothing at all for %s', (_, products) => {
    const { container } = mount(products)

    expect(container.innerHTML).toBe('')
  })
})

describe('ExperienceProducts links', () => {
  it.each([
    ['fr', 'App Store', 'Google Play', 'Site web'],
    ['en', 'App Store', 'Google Play', 'Website'],
  ] as const)(
    'names every link with its label and the product (%s)',
    (locale, appStore, googlePlay, website) => {
      mount([praatje], locale)

      const links = within(tile('Praatje'))

      for (const [label, href] of [
        [appStore, praatje.appStore],
        [googlePlay, praatje.googlePlay],
        [website, praatje.website],
      ] as const) {
        const link = links.getByRole('link', { name: new RegExp(`^${label} ↗\\s*Praatje$`) })

        expect(link.getAttribute('href')).toBe(href)
      }

      expect(links.getAllByRole('link')).toHaveLength(3)
    },
  )

  it('opens them in a new tab, without a referrer', () => {
    mount([praatje])

    for (const link of screen.getAllByRole('link')) {
      expect(link.getAttribute('target')).toBe('_blank')
      expect(link.getAttribute('rel')).toBe('noreferrer')
    }
  })

  it.each([
    ['appStore', 'App Store'],
    ['googlePlay', 'Google Play'],
    ['website', 'Site web'],
  ] as const)('renders only the %s link when it is the only one filled', (field, label) => {
    mount([{ ...mesh, appStore: null, googlePlay: '', [field]: 'https://exemple.com' }])

    const links = screen.getAllByRole('link')

    expect(links).toHaveLength(1)
    expect(screen.getByRole('link', { name: new RegExp(`^${label} ↗\\s*Mesh$`) })).toBe(links[0])
  })

  it('renders no link, and so no clickable tile, for a product without any', () => {
    mount([{ ...mesh, appStore: '', googlePlay: null }])

    expect(screen.queryByRole('link')).toBeNull()
    expect(screen.queryByRole('button')).toBeNull()
  })
})

describe('ExperienceProducts logo', () => {
  it('shows the logo as a decorative image, the name already saying it', () => {
    mount([praatje])

    const image = tile('Praatje').querySelector('img')!

    expect(image.getAttribute('alt')).toBe('')
    expect(image.getAttribute('src')).toContain('praatje.png')
    expect(within(tile('Praatje')).queryByText('P')).toBeNull()
  })

  it.each([
    ['is not set', undefined],
    ['is null (trashed upload)', null],
  ])('shows the initial of the name, hidden from screen readers, when it %s', (_, value) => {
    mount([{ ...mesh, logo: value }])

    const initial = within(tile('Mesh')).getByText('M')

    expect(initial.closest('[aria-hidden="true"]')).not.toBeNull()
    expect(tile('Mesh').querySelector('img')).toBeNull()
  })
})
