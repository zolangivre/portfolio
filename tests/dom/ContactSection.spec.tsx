import { cleanup, render, screen } from '@testing-library/react'
import type { ReactNode } from 'react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

import { ContactSection } from '@/components/sections/ContactSection'
import { getDictionary } from '@/lib/i18n/dictionary'
import type { Setting } from '@/payload-types'

// The form posts to a server action: not under test here, only its presence.
vi.mock('@/lib/actions/contact', () => ({ submitContactForm: vi.fn() }))
vi.mock('@/components/ui/Reveal', () => ({
  Reveal: ({ children, className }: { children: ReactNode; className?: string }) => (
    <div className={className}>{children}</div>
  ),
}))

const dictionary = getDictionary('fr')

const mount = (settings: Partial<Setting> | null) =>
  render(
    <ContactSection contact={null} dictionary={dictionary} settings={settings as Setting | null} />,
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
