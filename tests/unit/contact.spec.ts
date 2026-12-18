import { beforeEach, describe, expect, it, vi } from 'vitest'

import { submitContactForm } from '@/lib/actions/contact'
import { countMessagesSince, createMessage } from '@/lib/queries/messages'

vi.mock('@/lib/queries/messages', () => ({
  CONTACT_CEILING: { max: 10, windowMs: 10 * 60 * 1000 },
  countMessagesSince: vi.fn(),
  createMessage: vi.fn(),
}))

const valid = { email: 'visitor@example.com', message: 'Hello there', name: 'Visitor' }

const submit = (fields: Record<string, string>) => {
  const formData = new FormData()

  for (const [key, value] of Object.entries(fields)) {
    formData.set(key, value)
  }

  return submitContactForm({ success: false }, formData)
}

beforeEach(() => {
  vi.mocked(createMessage).mockResolvedValue({ success: true })
  vi.mocked(countMessagesSince).mockResolvedValue(0)
})

describe('submitContactForm', () => {
  it('saves a valid message, trimmed', async () => {
    const result = await submit({
      email: ' visitor@example.com ',
      message: '\nHello there ',
      name: ' Visitor',
    })

    expect(result).toEqual({ success: true })
    expect(createMessage).toHaveBeenCalledWith(valid)
  })

  it('reports success to a bot that filled the honeypot, without saving', async () => {
    expect(await submit({ ...valid, company: 'Spam Inc' })).toEqual({ success: true })
    expect(createMessage).not.toHaveBeenCalled()
  })

  it('ignores a whitespace-only honeypot (autofill)', async () => {
    expect(await submit({ ...valid, company: '   ' })).toEqual({ success: true })
    expect(createMessage).toHaveBeenCalledOnce()
  })

  it.each(['name', 'email', 'message'] as const)('rejects a missing %s', async (field) => {
    const fields: Record<string, string> = { ...valid }
    delete fields[field]

    expect(await submit(fields)).toMatchObject({ error: 'missing-fields', field, success: false })
    expect(await submit({ ...valid, [field]: '   ' })).toMatchObject({
      error: 'missing-fields',
      field,
      success: false,
    })
    expect(createMessage).not.toHaveBeenCalled()
  })

  it.each(['plain', 'a@b', 'a b@example.com', '@example.com', 'visitor@'])(
    'rejects the malformed email %j',
    async (email) => {
      expect(await submit({ ...valid, email })).toMatchObject({
        error: 'invalid-email',
        field: 'email',
        success: false,
      })
    },
  )

  it('accepts every field at its limit', async () => {
    const atLimit = {
      email: `${'a'.repeat(242)}@example.com`,
      message: 'm'.repeat(5000),
      name: 'n'.repeat(120),
    }

    expect(await submit(atLimit)).toEqual({ success: true })
  })

  // Real visitors can't get here — the inputs carry the same maxLength — so
  // only a scripted post sees this, and the generic message is acceptable.
  it.each([
    ['name', 'n'.repeat(121)],
    ['email', `${'a'.repeat(243)}@example.com`],
    ['message', 'm'.repeat(5001)],
  ])('rejects an over-long %s as missing-fields', async (field, value) => {
    expect(await submit({ ...valid, [field]: value })).toMatchObject({
      error: 'missing-fields',
      field,
      success: false,
    })
    expect(createMessage).not.toHaveBeenCalled()
  })

  it('reports a server error when the message could not be saved', async () => {
    vi.mocked(createMessage).mockResolvedValue({ success: false })

    expect(await submit(valid)).toEqual({
      error: 'server-error',
      field: undefined,
      success: false,
      values: valid,
    })
  })

  it('sends the trimmed input back on error, so the form can restore it', async () => {
    expect(await submit({ ...valid, email: ' nope ' })).toMatchObject({
      values: { ...valid, email: 'nope' },
    })
  })

  it('still saves the 10th message of the window', async () => {
    vi.mocked(countMessagesSince).mockResolvedValue(9)

    expect(await submit(valid)).toEqual({ success: true })
    expect(createMessage).toHaveBeenCalledWith(valid)
  })

  it('refuses the 11th message of the window, keeping what was typed', async () => {
    vi.mocked(countMessagesSince).mockResolvedValue(10)

    const result = await submit(valid)

    expect(result).toEqual({
      error: 'rate-limited',
      field: undefined,
      success: false,
      values: valid,
    })
    expect(result.field).toBeUndefined()
    expect(createMessage).not.toHaveBeenCalled()
  })

  it('counts the messages of the last 10 minutes', async () => {
    vi.useFakeTimers()
    vi.setSystemTime(new Date('2026-12-18T12:00:00.000Z'))

    try {
      await submit(valid)
    } finally {
      vi.useRealTimers()
    }

    expect(countMessagesSince).toHaveBeenCalledWith(new Date('2026-12-18T11:50:00.000Z'))
  })

  it('does not consult the ceiling for a honeypot or an invalid message', async () => {
    await submit({ ...valid, company: 'Spam Inc' })
    await submit({ ...valid, email: 'nope' })
    await submit({ ...valid, name: '  ' })

    expect(countMessagesSince).not.toHaveBeenCalled()
  })
})
