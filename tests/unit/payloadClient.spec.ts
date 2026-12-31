import { getPayload } from 'payload'
import { expect, it, vi } from 'vitest'

import { getPayloadClient } from '@/lib/payload'

vi.mock('@payload-config', () => ({ default: Promise.resolve({}) }))
vi.mock('payload', () => ({ getPayload: vi.fn() }))

// Outside a server render React's `cache` remembers nothing. This one keeps
// the first result, a rejected promise included, as it does during a render.
vi.mock('react', async (importOriginal) => ({
  ...(await importOriginal<typeof import('react')>()),
  cache: <Result>(fn: () => Result) => {
    let kept: { result: Result } | undefined

    return () => (kept ??= { result: fn() }).result
  },
}))

it('connects again after a failed connection, within the same render', async () => {
  const payload = { db: {} }
  vi.mocked(getPayload)
    .mockRejectedValueOnce(new Error('cannot connect to Postgres'))
    .mockResolvedValueOnce(payload as never)

  await expect(getPayloadClient()).rejects.toThrow('cannot connect to Postgres')
  expect(await getPayloadClient()).toBe(payload)
})
