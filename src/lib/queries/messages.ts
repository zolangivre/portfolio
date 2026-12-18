import { getPayloadClient } from '../payload'

export interface CreateMessageInput {
  name: string
  email: string
  message: string
}

/**
 * How many messages the contact form takes in a sliding window before it
 * refuses new ones. The ceiling is global — every visitor together, no IP is
 * stored — so a script replaying the server action can't fill the inbox, at
 * the cost of blocking real visitors for at most one window during a flood.
 * Fine for a portfolio, where ten messages in ten minutes never happens.
 * Count then create, without a lock: a burst of parallel requests can all
 * read a count under the ceiling and overshoot it once; the next ones wait.
 */
export const CONTACT_CEILING = { max: 10, windowMs: 10 * 60 * 1000 } as const

/**
 * Messages created after `since`, the trash included: moving spam to the
 * trash mustn't reopen the gate. On error it counts nothing and lets the
 * message through; creating it will fail too if the database is really down.
 */
export async function countMessagesSince(since: Date): Promise<number> {
  try {
    const payload = await getPayloadClient()

    const { totalDocs } = await payload.count({
      collection: 'messages',
      trash: true,
      where: { createdAt: { greater_than: since.toISOString() } },
    })

    return totalDocs
  } catch (error) {
    console.error('Failed to count recent contact messages.', error)

    return 0
  }
}

export async function createMessage(input: CreateMessageInput): Promise<{ success: boolean }> {
  try {
    const payload = await getPayloadClient()

    await payload.create({
      collection: 'messages',
      data: input,
    })

    return { success: true }
  } catch (error) {
    console.error('Failed to save contact message to Payload.', error)

    return { success: false }
  }
}
