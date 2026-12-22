import { headers } from 'next/headers'
import { beforeEach, describe, expect, it, vi } from 'vitest'

import { submitContactForm } from '@/lib/actions/contact'
import { contactClientKey } from '@/lib/contactClient'
import { createContactMessage } from '@/lib/queries/messages'

vi.mock('@/lib/queries/messages', () => ({
  createContactMessage: vi.fn(),
}))

vi.mock('next/headers', () => ({
  headers: vi.fn(),
}))

const SECRET = 'test-secret'

const valid = { email: 'visitor@example.com', message: 'Hello there', name: 'Visitor' }

const submit = (fields: Record<string, string>) => {
  const formData = new FormData()

  for (const [key, value] of Object.entries(fields)) {
    formData.set(key, value)
  }

  return submitContactForm({ success: false }, formData)
}

const requestFrom = (address?: string) =>
  vi
    .mocked(headers)
    .mockResolvedValue(
      new Headers(address ? { 'x-forwarded-for': `${address}, 10.0.0.1` } : {}) as never,
    )

const requestWith = (init: Record<string, string>) =>
  vi.mocked(headers).mockResolvedValue(new Headers(init) as never)

/** A visitor reaching Vercel through the Cloudflare server `edge`. */
const requestThroughCloudflare = (visitor: string, edge = '162.158.1.1') =>
  requestWith({ 'cf-connecting-ip': visitor, 'x-forwarded-for': edge })

/** Everything the action wrote to the console, one string per call. */
const consoleLines = () =>
  (['debug', 'error', 'info', 'log', 'warn'] as const).flatMap((level) =>
    vi.mocked(console[level]).mock.calls.map((args) => args.map(String).join(' ')),
  )

/** The sender key the action passed for its last message. */
const lastSenderKey = () => vi.mocked(createContactMessage).mock.lastCall?.[1]

beforeEach(() => {
  vi.stubEnv('PAYLOAD_SECRET', SECRET)
  vi.stubEnv('VERCEL', '1')
  for (const level of ['debug', 'error', 'info', 'log', 'warn'] as const) {
    vi.spyOn(console, level).mockImplementation(() => {})
  }
  vi.mocked(createContactMessage).mockResolvedValue('created')
  requestFrom('203.0.113.7')
})

describe('submitContactForm', () => {
  it('saves a valid message, trimmed', async () => {
    const result = await submit({
      email: ' visitor@example.com ',
      message: '\nHello there ',
      name: ' Visitor',
    })

    expect(result).toEqual({ success: true })
    expect(createContactMessage).toHaveBeenCalledWith(valid, expect.any(String), expect.any(Date))
  })

  it('reports success to a bot that filled the honeypot, without saving', async () => {
    expect(await submit({ ...valid, company: 'Spam Inc' })).toEqual({ success: true })
    expect(createContactMessage).not.toHaveBeenCalled()
  })

  it('ignores a whitespace-only honeypot (autofill)', async () => {
    expect(await submit({ ...valid, company: '   ' })).toEqual({ success: true })
    expect(createContactMessage).toHaveBeenCalledOnce()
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
    expect(createContactMessage).not.toHaveBeenCalled()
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
    expect(createContactMessage).not.toHaveBeenCalled()
  })

  it('reports a server error when the message could not be saved', async () => {
    vi.mocked(createContactMessage).mockResolvedValue('error')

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

  it('refuses a visitor past their own limit, keeping what was typed', async () => {
    vi.mocked(createContactMessage).mockResolvedValue('sender-limited')

    const result = await submit(valid)

    expect(result).toEqual({
      error: 'sender-limited',
      field: undefined,
      success: false,
      values: valid,
    })
  })

  it('refuses a message past the global ceiling, keeping what was typed', async () => {
    vi.mocked(createContactMessage).mockResolvedValue('rate-limited')

    expect(await submit(valid)).toEqual({
      error: 'rate-limited',
      field: undefined,
      success: false,
      values: valid,
    })
  })

  it('keys the message on the hashed client address, never the address itself', async () => {
    vi.useFakeTimers()
    vi.setSystemTime(new Date('2026-12-18T12:00:00.000Z'))

    try {
      await submit(valid)
    } finally {
      vi.useRealTimers()
    }

    const [, senderKey, now] = vi.mocked(createContactMessage).mock.lastCall ?? []

    expect(now).toEqual(new Date('2026-12-18T12:00:00.000Z'))
    expect(senderKey).toBe(
      contactClientKey('203.0.113.7', new Date('2026-12-18T12:00:00.000Z'), SECRET),
    )
    expect(senderKey).not.toContain('203.0.113.7')
  })

  it('gives two visitors two keys, and one visitor the same key twice', async () => {
    await submit(valid)
    const first = lastSenderKey()

    await submit(valid)
    expect(lastSenderKey()).toBe(first)

    requestFrom('198.51.100.20')
    await submit(valid)
    expect(lastSenderKey()).not.toBe(first)
  })

  it('still limits a request with no client address, under a shared key', async () => {
    requestFrom()
    await submit(valid)

    expect(lastSenderKey()).toBe(contactClientKey(null, new Date(), SECRET))
  })

  it('does not consult the limits for a honeypot or an invalid message', async () => {
    await submit({ ...valid, company: 'Spam Inc' })
    await submit({ ...valid, email: 'nope' })
    await submit({ ...valid, name: '  ' })

    expect(createContactMessage).not.toHaveBeenCalled()
  })

  it('keys a visitor behind Cloudflare on their own address', async () => {
    requestThroughCloudflare('198.51.100.9')
    await submit(valid)

    const [, senderKey, now] = vi.mocked(createContactMessage).mock.lastCall ?? []

    expect(senderKey).toBe(contactClientKey('198.51.100.9', now as Date, SECRET))
  })

  it('tells apart two visitors leaving through one Cloudflare server', async () => {
    requestThroughCloudflare('198.51.100.9')
    await submit(valid)
    const first = lastSenderKey()

    requestThroughCloudflare('198.51.100.20')
    await submit(valid)

    expect(lastSenderKey()).not.toBe(first)
  })

  it('keeps one key for a visitor spread over several Cloudflare servers', async () => {
    requestThroughCloudflare('198.51.100.9', '162.158.1.1')
    await submit(valid)
    const first = lastSenderKey()

    requestThroughCloudflare('198.51.100.9', '172.64.0.1')
    await submit(valid)

    expect(lastSenderKey()).toBe(first)
  })

  it('gives a direct caller no new key for a forged cf-connecting-ip', async () => {
    await submit(valid)
    const first = lastSenderKey()

    requestWith({ 'cf-connecting-ip': '198.51.100.9', 'x-forwarded-for': '203.0.113.7' })
    await submit(valid)

    expect(lastSenderKey()).toBe(first)
  })

  it('puts every request under the shared key off Vercel', async () => {
    vi.stubEnv('VERCEL', undefined)
    await submit(valid)

    const [, senderKey, now] = vi.mocked(createContactMessage).mock.lastCall ?? []

    expect(senderKey).toBe(contactClientKey(null, now as Date, SECRET))
  })

  it.each([
    ['direct', () => requestFrom('203.0.113.7')],
    ['cloudflare', () => requestThroughCloudflare('198.51.100.9')],
    ['none', () => requestFrom()],
  ])('logs that the client came via %s, before saving', async (via, arrange) => {
    arrange()
    await submit(valid)

    expect(console.info).toHaveBeenCalledExactlyOnceWith(`[contact] client via ${via}`)
    expect(vi.mocked(console.info).mock.invocationCallOrder[0]).toBeLessThan(
      vi.mocked(createContactMessage).mock.invocationCallOrder[0],
    )
  })

  it('logs neither an address nor the key', async () => {
    requestThroughCloudflare('198.51.100.9')
    await submit(valid)

    const lines = consoleLines()

    // Without this, an action that logs nothing would pass.
    expect(lines).toContain('[contact] client via cloudflare')
    for (const secret of ['198.51.100.9', '162.158.1.1', String(lastSenderKey())]) {
      expect(lines.join('\n')).not.toContain(secret)
    }
  })
})
