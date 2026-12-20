import { sql, type PostgresAdapter } from '@payloadcms/db-postgres'
import type { Payload, Where } from 'payload'

import { NOTIFY_AFTER_COMMIT, sendNewMessageNotification } from '@/hooks/notifyNewMessage'

import { getPayloadClient } from '../payload'

export interface CreateMessageInput {
  name: string
  email: string
  message: string
}

/**
 * How many messages the contact form takes in a sliding window before it
 * refuses new ones, the trash included (moving spam to the trash mustn't
 * reopen the gate).
 *
 * - perClient: one visitor, told apart by the keyed hash of their address
 *   (src/lib/contactClient.ts). Stops a script replaying the server action
 *   without blocking anyone else.
 * - global: every visitor together. The backstop for a flood spread over
 *   many addresses. Set well above what a portfolio ever gets, so one
 *   visitor can't reach it alone.
 */
export const CONTACT_LIMITS = {
  global: { max: 30, windowMs: 10 * 60 * 1000 },
  perClient: { max: 5, windowMs: 10 * 60 * 1000 },
} as const

/** How long a submission waits for the one before it (lockContactForm). */
const CONTACT_LOCK_TIMEOUT = '5s'

/**
 * - sender-limited: this visitor reached their own limit.
 * - rate-limited: every visitor together reached the global ceiling.
 */
export type CreateContactMessageResult = 'created' | 'error' | 'rate-limited' | 'sender-limited'

type TransactionID = number | string

/**
 * Messages created after `since`, the trash included, optionally from one
 * sender only. Throws on error: the caller decides what a failed count means.
 */
export async function countMessagesSince(
  since: Date,
  options: { payload?: Payload; senderKey?: string; transactionID?: TransactionID } = {},
): Promise<number> {
  const payload = options.payload ?? (await getPayloadClient())
  const where: Where = { createdAt: { greater_than: since.toISOString() } }

  if (options.senderKey !== undefined) {
    where.senderKey = { equals: options.senderKey }
  }

  const { totalDocs } = await payload.count({
    collection: 'messages',
    req: options.transactionID === undefined ? undefined : { transactionID: options.transactionID },
    trash: true,
    where,
  })

  return totalDocs
}

/**
 * Holds every other contact submission until this transaction ends, so the
 * counts below can't change between reading them and creating the message:
 * without it, a burst of parallel requests all read a count under the limit
 * and all get through. Released by the commit or the rollback.
 *
 * The lock covers two counts and an insert, a few milliseconds: the
 * notification email is sent after the commit. A waiting submission still
 * gives up after CONTACT_LOCK_TIMEOUT ('error'): each waiter holds a pool
 * connection, so during a flood the waiters could otherwise fill the pool and
 * leave the lock holder without one.
 */
async function lockContactForm(payload: Payload, transactionID: TransactionID): Promise<void> {
  const session = (payload.db as unknown as PostgresAdapter).sessions[transactionID]

  if (!session) {
    throw new Error('The contact form transaction has no database session.')
  }

  await session.db.execute(sql.raw(`SET LOCAL lock_timeout = '${CONTACT_LOCK_TIMEOUT}'`))
  await session.db.execute(sql`SELECT pg_advisory_xact_lock(hashtext('contact-form'))`)
}

/**
 * Saves a visitor's message unless they, or every visitor together, already
 * reached the limit of the window.
 *
 * Fails closed: if the limit can't be checked, nothing is saved and the
 * visitor is told to try again ('error'), rather than letting the message
 * through unchecked. A database that can't count can rarely write either, and
 * the form already points to the email address as a way around.
 */
export async function createContactMessage(
  input: CreateMessageInput,
  senderKey: string,
  now: Date = new Date(),
): Promise<CreateContactMessageResult> {
  let payload: Payload | undefined
  let transactionID: TransactionID | null | undefined

  try {
    payload = await getPayloadClient()
    transactionID = await payload.db.beginTransaction()

    if (transactionID == null) {
      throw new Error('The contact form needs a database adapter with transactions.')
    }

    await lockContactForm(payload, transactionID)

    const since = (windowMs: number) => new Date(now.getTime() - windowMs)
    const fromClient = await countMessagesSince(since(CONTACT_LIMITS.perClient.windowMs), {
      payload,
      senderKey,
      transactionID,
    })
    const overall = await countMessagesSince(since(CONTACT_LIMITS.global.windowMs), {
      payload,
      transactionID,
    })

    const refusal =
      fromClient >= CONTACT_LIMITS.perClient.max
        ? 'sender-limited'
        : overall >= CONTACT_LIMITS.global.max
          ? 'rate-limited'
          : null

    if (refusal) {
      await payload.db.rollbackTransaction(transactionID)

      return refusal
    }

    const doc = await payload.create({
      collection: 'messages',
      // The email waits until the lock is released, below.
      context: { [NOTIFY_AFTER_COMMIT]: true },
      data: { ...input, senderKey },
      req: { transactionID },
    })
    await payload.db.commitTransaction(transactionID)
    transactionID = null

    // Outside the lock: a slow or unreachable Resend delays this visitor's
    // answer only, never the next visitor's submission. Never throws.
    await sendNewMessageNotification(doc, payload)

    return 'created'
  } catch (error) {
    console.error('Failed to save contact message to Payload.', error)

    if (payload && transactionID != null) {
      // Already gone if Payload rolled it back itself; that's a no-op then.
      await payload.db.rollbackTransaction(transactionID).catch(() => undefined)
    }

    return 'error'
  }
}
