import { beforeEach, describe, expect, it, vi } from 'vitest'

import { NOTIFY_AFTER_COMMIT, sendNewMessageNotification } from '@/hooks/notifyNewMessage'
import { getPayloadClient } from '@/lib/payload'
import { CONTACT_LIMITS, createContactMessage } from '@/lib/queries/messages'

/**
 * createContactMessage's decisions with Payload mocked: which limit refuses,
 * and that every failure fails closed and ends the transaction. The real
 * database (lock, trash, concurrency) is tests/int/contactCeiling.int.spec.ts.
 */

vi.mock('@/lib/payload', () => ({ getPayloadClient: vi.fn() }))
vi.mock('@/hooks/notifyNewMessage', () => ({
  NOTIFY_AFTER_COMMIT: 'notifyAfterCommit',
  sendNewMessageNotification: vi.fn(),
}))

const TX = 'tx-1'
const now = new Date('2026-12-18T12:00:00.000Z')
const input = { email: 'visitor@example.com', message: 'Hello there', name: 'Visitor' }

const execute = vi.fn()
const payload = {
  count: vi.fn(),
  create: vi.fn(),
  db: {
    beginTransaction: vi.fn(),
    commitTransaction: vi.fn(),
    rollbackTransaction: vi.fn(),
    sessions: { [TX]: { db: { execute } } },
  },
}

/** Counts answered in call order: this sender's first, then everyone's. */
const counts = (fromClient: number, overall: number) =>
  payload.count
    .mockResolvedValueOnce({ totalDocs: fromClient })
    .mockResolvedValueOnce({ totalDocs: overall })

const create = () => createContactMessage(input, 'sender-a', now)

beforeEach(() => {
  vi.spyOn(console, 'error').mockImplementation(() => undefined)
  vi.mocked(getPayloadClient).mockResolvedValue(payload as never)
  payload.db.beginTransaction.mockResolvedValue(TX)
  payload.db.rollbackTransaction.mockResolvedValue(undefined)
  payload.db.commitTransaction.mockResolvedValue(undefined)
  payload.create.mockResolvedValue({ id: 1, ...input })
  vi.mocked(sendNewMessageNotification).mockResolvedValue(undefined)
  execute.mockResolvedValue(undefined)
})

describe('createContactMessage', () => {
  it('saves a message under both limits, inside the locked transaction', async () => {
    counts(CONTACT_LIMITS.perClient.max - 1, CONTACT_LIMITS.global.max - 1)

    expect(await create()).toBe('created')

    expect(execute).toHaveBeenCalledTimes(2) // lock_timeout, then the lock
    expect(payload.create).toHaveBeenCalledWith({
      collection: 'messages',
      context: { [NOTIFY_AFTER_COMMIT]: true },
      data: { ...input, senderKey: 'sender-a' },
      req: { transactionID: TX },
    })
    expect(payload.db.commitTransaction).toHaveBeenCalledWith(TX)
    expect(payload.db.rollbackTransaction).not.toHaveBeenCalled()
  })

  it('sends the notification only once the lock is released', async () => {
    counts(0, 0)

    await create()

    expect(sendNewMessageNotification).toHaveBeenCalledWith({ id: 1, ...input }, payload)
    expect(vi.mocked(sendNewMessageNotification).mock.invocationCallOrder[0]).toBeGreaterThan(
      payload.db.commitTransaction.mock.invocationCallOrder[0]!,
    )
  })

  it('sends no notification for a refused or failed message', async () => {
    counts(CONTACT_LIMITS.perClient.max, 0)
    await create()

    payload.count.mockRejectedValue(new Error('connection lost'))
    await create()

    expect(sendNewMessageNotification).not.toHaveBeenCalled()
  })

  it('counts this sender, then everyone, over the window, trash included', async () => {
    counts(0, 0)

    await create()

    const since = new Date(now.getTime() - CONTACT_LIMITS.perClient.windowMs).toISOString()

    expect(payload.count).toHaveBeenNthCalledWith(1, {
      collection: 'messages',
      req: { transactionID: TX },
      trash: true,
      where: { createdAt: { greater_than: since }, senderKey: { equals: 'sender-a' } },
    })
    expect(payload.count).toHaveBeenNthCalledWith(2, {
      collection: 'messages',
      req: { transactionID: TX },
      trash: true,
      where: { createdAt: { greater_than: since } },
    })
  })

  it('refuses a sender at their limit, even with room globally', async () => {
    counts(CONTACT_LIMITS.perClient.max, 0)

    expect(await create()).toBe('sender-limited')
    expect(payload.create).not.toHaveBeenCalled()
    expect(payload.db.rollbackTransaction).toHaveBeenCalledWith(TX)
  })

  it('refuses a new sender once the global ceiling is reached', async () => {
    counts(0, CONTACT_LIMITS.global.max)

    expect(await create()).toBe('rate-limited')
    expect(payload.create).not.toHaveBeenCalled()
    expect(payload.db.rollbackTransaction).toHaveBeenCalledWith(TX)
  })

  it('names the sender’s own limit when both are reached', async () => {
    counts(CONTACT_LIMITS.perClient.max, CONTACT_LIMITS.global.max)

    expect(await create()).toBe('sender-limited')
  })

  it('fails closed when counting throws: nothing saved, transaction rolled back', async () => {
    payload.count.mockRejectedValue(new Error('connection lost'))

    expect(await create()).toBe('error')
    expect(payload.create).not.toHaveBeenCalled()
    expect(payload.db.commitTransaction).not.toHaveBeenCalled()
    expect(payload.db.rollbackTransaction).toHaveBeenCalledWith(TX)
  })

  it('fails closed when the global count alone throws', async () => {
    payload.count
      .mockResolvedValueOnce({ totalDocs: 0 })
      .mockRejectedValueOnce(new Error('connection lost'))

    expect(await create()).toBe('error')
    expect(payload.create).not.toHaveBeenCalled()
  })

  it('fails closed when the lock times out', async () => {
    execute
      .mockResolvedValueOnce(undefined)
      .mockRejectedValueOnce(new Error('canceling statement due to lock timeout'))

    expect(await create()).toBe('error')
    expect(payload.count).not.toHaveBeenCalled()
    expect(payload.db.rollbackTransaction).toHaveBeenCalledWith(TX)
  })

  it('fails closed without transactions, since the limit can’t be enforced', async () => {
    payload.db.beginTransaction.mockResolvedValue(null)

    expect(await create()).toBe('error')
    expect(payload.count).not.toHaveBeenCalled()
    expect(payload.create).not.toHaveBeenCalled()
  })

  it('reports an error when the save fails, and rolls back', async () => {
    counts(0, 0)
    payload.create.mockRejectedValue(new Error('validation'))

    expect(await create()).toBe('error')
    expect(payload.db.commitTransaction).not.toHaveBeenCalled()
    expect(payload.db.rollbackTransaction).toHaveBeenCalledWith(TX)
  })

  it('reports an error when Payload itself is unavailable', async () => {
    vi.mocked(getPayloadClient).mockRejectedValue(new Error('no database'))

    expect(await create()).toBe('error')
    expect(payload.db.rollbackTransaction).not.toHaveBeenCalled()
  })
})
