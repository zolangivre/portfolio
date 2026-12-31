import { DynamicServerError } from 'next/dist/client/components/hooks-server-context'
import { notFound, redirect } from 'next/navigation'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

import { RETRY_DELAY_MS, retryRead } from '@/lib/retryRead'

/** The error Next itself throws, so the test can't drift from its real shape. */
const thrownBy = (run: () => unknown): unknown => {
  try {
    run()
  } catch (error) {
    return error
  }

  throw new Error('Expected Next to throw.')
}

const read = vi.fn<(...args: unknown[]) => Promise<string>>()
let consoleError: ReturnType<typeof vi.spyOn>

beforeEach(() => {
  vi.useFakeTimers()
  consoleError = vi.spyOn(console, 'error').mockImplementation(() => undefined)
})

afterEach(() => {
  vi.useRealTimers()
})

describe('retryRead', () => {
  it('returns a first successful read, without a second call or a wait', async () => {
    read.mockResolvedValue('value')

    await expect(retryRead(read, 'fr', false)).resolves.toBe('value')

    expect(read).toHaveBeenCalledTimes(1)
    expect(read).toHaveBeenCalledWith('fr', false)
    expect(vi.getTimerCount()).toBe(0)
  })

  it('reads again 300 ms after a failure, not before, with the same arguments', async () => {
    read.mockRejectedValueOnce(new Error('connection lost')).mockResolvedValueOnce('value')

    const result = retryRead(read, 'alpha', 'en', true)

    expect(RETRY_DELAY_MS).toBe(300)
    await vi.advanceTimersByTimeAsync(RETRY_DELAY_MS - 1)
    expect(read).toHaveBeenCalledTimes(1)

    await vi.advanceTimersByTimeAsync(1)
    expect(read).toHaveBeenCalledTimes(2)
    await expect(result).resolves.toBe('value')
    expect(read.mock.calls).toEqual([
      ['alpha', 'en', true],
      ['alpha', 'en', true],
    ])
    expect(consoleError).not.toHaveBeenCalled()
  })

  it('gives up after one retry, rejecting with the second error', async () => {
    const second = new Error('still down')
    read
      .mockRejectedValueOnce(new Error('connection lost'))
      .mockRejectedValueOnce(second)
      .mockResolvedValue('too late')

    const rejected = expect(retryRead(read)).rejects.toBe(second)
    await vi.runAllTimersAsync()
    await rejected

    expect(read).toHaveBeenCalledTimes(2)
    // Logging is the caller's: it keeps its own message.
    expect(consoleError).not.toHaveBeenCalled()
  })

  it.each([
    ['notFound()', () => thrownBy(() => notFound())],
    ['redirect()', () => thrownBy(() => redirect('/fr'))],
    ['a dynamic rendering error', () => new DynamicServerError('Route used `cookies`.')],
  ])('rethrows %s at once, as is, without a retry', async (_name, makeError) => {
    const error = makeError()
    read.mockRejectedValueOnce(error).mockResolvedValue('value')

    const rejected = expect(retryRead(read)).rejects.toBe(error)
    // No delay scheduled: the error is not treated as a database failure.
    await vi.advanceTimersByTimeAsync(0)
    expect(vi.getTimerCount()).toBe(0)
    await rejected

    expect(read).toHaveBeenCalledTimes(1)
  })
})
