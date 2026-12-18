import { cleanup, render } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

import { TestimonialCard } from '@/components/cards/TestimonialCard'
import { getDictionary } from '@/lib/i18n/dictionary'
import type { Testimonial } from '@/payload-types'

const testimonial = {
  author: 'Camille',
  createdAt: '2026-01-01T00:00:00.000Z',
  id: 1,
  quote: 'Un travail soigné.',
  updatedAt: '2026-01-01T00:00:00.000Z',
} as unknown as Testimonial

const quoteOf = (locale: 'en' | 'fr') => {
  const { container } = render(
    <TestimonialCard dictionary={getDictionary(locale)} testimonial={testimonial} />,
  )

  return container.querySelector('p')!.textContent
}

describe('TestimonialCard quotes', () => {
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

  it('wraps the French quote in guillemets with a no-break space inside', () => {
    expect(quoteOf('fr')).toBe('«\u00a0Un travail soigné.\u00a0»')
  })

  it('wraps the English quote in curly double quotes', () => {
    expect(quoteOf('en')).toBe('“Un travail soigné.”')
  })
})
