import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import { afterEach, describe, expect, it } from 'vitest'

import { AdjacentNav } from '@/components/ui/AdjacentNav'

afterEach(cleanup)

const next = {
  href: '/fr/projects/suivant',
  imageAlt: 'Couverture suivante',
  imageUrl: 'https://media.test/next.webp',
  title: 'Projet suivant',
}

const mount = (item: typeof next & { darkImageUrl?: string; transitionName?: string }) =>
  render(
    <AdjacentNav
      ariaLabel="Navigation"
      next={item}
      nextLabel="Suivant"
      previousLabel="Précédent"
    />,
  )

describe('AdjacentNav thumbnail', () => {
  it('is removed, with no <img> left, when its file fails', () => {
    const { container } = mount(next)

    fireEvent.error(screen.getByAltText('Couverture suivante'))

    expect(container.querySelector('img')).toBeNull()
    expect(screen.getByRole('link', { name: /Projet suivant/ })).toBeTruthy()
  })

  it('is removed too when it carries a transition name', () => {
    const { container } = mount({ ...next, transitionName: 'media-morph-x' })

    fireEvent.error(screen.getByAltText('Couverture suivante'))

    expect(container.querySelector('img')).toBeNull()
  })

  it('removes only the dark variant when only that file fails', () => {
    const { container } = mount({ ...next, darkImageUrl: 'https://media.test/next-dark.webp' })
    const images = container.querySelectorAll('img')

    expect(images).toHaveLength(2)
    fireEvent.error(images[1]!)

    expect(container.querySelectorAll('img')).toHaveLength(1)
  })
})
