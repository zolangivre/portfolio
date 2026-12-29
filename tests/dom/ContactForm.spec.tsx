import { act, cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

import { ContactForm } from '@/components/sections/ContactForm'
import { submitContactForm } from '@/lib/actions/contact'
import { getDictionary } from '@/lib/i18n/dictionary'

vi.mock('@/lib/actions/contact', () => ({ submitContactForm: vi.fn() }))

const dictionary = getDictionary('fr')
const { errors, fieldErrors } = dictionary.contact
const successMessage = 'Message bien reçu.'

const action = vi.mocked(submitContactForm)

const nameField = () => screen.getByRole('textbox', { name: dictionary.contact.formNameLabel })
const emailField = () => screen.getByRole('textbox', { name: dictionary.contact.formEmailLabel })
const messageField = () =>
  screen.getByRole('textbox', { name: dictionary.contact.formMessageLabel })

const mount = () => render(<ContactForm dictionary={dictionary} successMessage={successMessage} />)

const type = (field: HTMLElement, value: string) => fireEvent.change(field, { target: { value } })

const submit = () =>
  act(async () => {
    fireEvent.click(screen.getByRole('button', { name: dictionary.contact.submitLabel }))
  })

const fillValid = () => {
  type(nameField(), 'Ada')
  type(emailField(), 'ada@example.com')
  type(messageField(), 'Bonjour')
}

/** The text of the element a field points to with aria-describedby. */
const description = (field: HTMLElement) =>
  document.getElementById(field.getAttribute('aria-describedby') ?? '')?.textContent

const failure = (error: 'rate-limited' | 'server-error') => ({
  error,
  success: false,
  values: { email: 'ada@example.com', message: 'Bonjour', name: 'Ada' },
})

/** The inline style of each alert at the moment it was put in the page. */
const alertsAsInserted = () => {
  const seen: { opacity: string; text: string | null; transform: string }[] = []
  const observer = new MutationObserver((records) => {
    for (const node of records.flatMap((record) => [...record.addedNodes])) {
      if (node instanceof HTMLElement && node.getAttribute('role') === 'alert') {
        const { opacity, transform } = node.style

        seen.push({ opacity, text: node.textContent, transform })
      }
    }
  })

  observer.observe(document.body, { childList: true, subtree: true })

  return seen
}

beforeEach(() => {
  action.mockReset()
  action.mockResolvedValue({ success: true })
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

describe('ContactForm checks in the browser', () => {
  it('shows the three errors of an empty form, focuses the name and sends nothing', async () => {
    mount()

    await submit()

    for (const [field, message] of [
      [nameField(), fieldErrors.name],
      [emailField(), fieldErrors.email],
      [messageField(), fieldErrors.message],
    ] as const) {
      expect(screen.getByText(message)).toBeTruthy()
      expect(field.getAttribute('aria-invalid')).toBe('true')
      expect(description(field)).toBe(message)
    }
    expect(document.activeElement).toBe(nameField())
    expect(action).not.toHaveBeenCalled()
  })

  it('focuses the email when the name is the only valid field', async () => {
    mount()
    type(nameField(), 'Ada')

    await submit()

    expect(document.activeElement).toBe(emailField())
    expect(nameField().getAttribute('aria-invalid')).toBeNull()
    expect(action).not.toHaveBeenCalled()
  })

  it('says nothing while typing, judges on leaving and clears once valid', async () => {
    mount()

    fireEvent.focus(emailField())
    type(emailField(), 'ada')

    expect(emailField().getAttribute('aria-invalid')).toBeNull()
    expect(screen.queryByText(fieldErrors.emailFormat)).toBeNull()

    fireEvent.blur(emailField())

    expect(emailField().getAttribute('aria-invalid')).toBe('true')
    expect(description(emailField())).toBe(fieldErrors.emailFormat)

    type(emailField(), 'ada@example.com')

    expect(emailField().getAttribute('aria-invalid')).toBeNull()
    expect(emailField().getAttribute('aria-describedby')).toBeNull()
    await waitFor(() => expect(screen.queryByText(fieldErrors.emailFormat)).toBeNull())
  })
})

describe('ContactForm answers from the server', () => {
  it('focuses the field an error is about, without raising an alert', async () => {
    action.mockResolvedValue({
      error: 'invalid-email',
      field: 'email',
      success: false,
      values: { email: 'ada@example.com', message: 'Bonjour', name: 'Ada' },
    })
    mount()
    fillValid()

    await submit()

    await waitFor(() => expect(document.activeElement).toBe(emailField()))
    expect(emailField().getAttribute('aria-invalid')).toBe('true')
    expect(description(emailField())).toBe(errors['invalid-email'])
    expect(screen.queryByRole('alert')).toBeNull()
  })

  it('raises an alert for an error about the whole form', async () => {
    action.mockResolvedValue({
      error: 'server-error',
      success: false,
      values: { email: 'ada@example.com', message: 'Bonjour', name: 'Ada' },
    })
    mount()
    fillValid()

    await submit()

    expect((await screen.findByRole('alert')).textContent).toBe(errors['server-error'])
  })

  it('brings the alert in from above, faded, like a field error', async () => {
    action.mockResolvedValue(failure('server-error'))
    mount()
    const inserted = alertsAsInserted()
    fillValid()

    await submit()
    const alert = await screen.findByRole('alert')

    // Motion mounts what starts at opacity 0 at 0.001, which browsers count as painted.
    expect(inserted).toEqual([
      { opacity: '0.001', text: errors['server-error'], transform: 'translateY(-4px)' },
    ])
    await waitFor(() => expect(alert.style.opacity).toBe('1'))
  })

  it('replaces an error with a different one: a single alert, which enters again', async () => {
    action
      .mockResolvedValueOnce(failure('server-error'))
      .mockResolvedValueOnce(failure('rate-limited'))
    mount()
    const inserted = alertsAsInserted()
    fillValid()

    await submit()
    const first = await screen.findByRole('alert')
    await submit()
    await screen.findByText(errors['rate-limited'])

    // At once, not after an exit: the first one never lingers beside it.
    const alerts = screen.getAllByRole('alert')
    expect(alerts.map((alert) => alert.textContent)).toEqual([errors['rate-limited']])
    expect(document.querySelectorAll('#contact-form-error')).toHaveLength(1)
    expect(alerts[0]).not.toBe(first)
    expect(inserted.at(-1)).toEqual({
      opacity: '0.001',
      text: errors['rate-limited'],
      transform: 'translateY(-4px)',
    })
  })

  it('writes the success message into a status region that was there, empty', async () => {
    mount()

    const status = screen.getByRole('status')

    expect(status.textContent).toBe('')

    fillValid()
    await submit()

    expect(action).toHaveBeenCalledTimes(1)
    await waitFor(() => expect(status.textContent).toBe(successMessage))
    expect(screen.getByRole('status')).toBe(status)
  })
})

describe('ContactForm submit button', () => {
  it('keeps the room of its longest label, and is named by the one shown', async () => {
    let send = (_state: ReturnType<typeof failure> | { success: boolean }) => {}
    action.mockReturnValue(new Promise((resolve) => (send = resolve)))
    mount()

    const { sendingLabel, submitLabel } = dictionary.contact
    const button = screen.getByRole('button', { name: submitLabel })
    expect(button.textContent).toBe(`${submitLabel}${sendingLabel}`)

    // A label waits faded out rather than `invisible`, which would cut the
    // cross-fade: jsdom has no stylesheet, so the class is all there is to read.
    const expectShown = (shown: string, waiting: string) => {
      const label = (text: string) => within(button).getByText(text)

      for (const text of [shown, waiting]) {
        expect(label(text).classList.contains('invisible')).toBe(false)
      }
      expect(label(shown).getAttribute('aria-hidden')).toBe('false')
      expect(label(shown).classList.contains('opacity-0')).toBe(false)
      expect(label(waiting).getAttribute('aria-hidden')).toBe('true')
      expect(label(waiting).classList.contains('opacity-0')).toBe(true)
    }

    expectShown(submitLabel, sendingLabel)

    fillValid()
    await submit()

    expect(screen.getByRole('button', { name: sendingLabel })).toBe(button)
    expect(button.textContent).toBe(`${submitLabel}${sendingLabel}`)
    expectShown(sendingLabel, submitLabel)

    await act(async () => send(failure('server-error')))

    expectShown(submitLabel, sendingLabel)
  })
})
