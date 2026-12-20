import { getPayload, type Payload } from 'payload'
import { afterAll, beforeAll, describe, expect, it } from 'vitest'

import { countMessagesSince } from '@/lib/queries/messages'
import configPromise from '@/payload.config'

/**
 * countMessagesSince feeds the contact form's ceiling: it must see every
 * message of the window, including the ones moved to the trash.
 */

const config = await configPromise

let payload: Payload
const ids: number[] = []

const createMessage = async (label: string) => {
  const doc = await payload.create({
    collection: 'messages',
    data: { email: 'ceiling@test.local', message: label, name: label },
  })
  ids.push(doc.id)
  return doc
}

beforeAll(async () => {
  payload = await getPayload({ config })
})

afterAll(async () => {
  for (const id of ids) {
    await payload.delete({ collection: 'messages', id, trash: true }).catch(() => undefined)
  }
  await payload?.destroy()
})

describe('countMessagesSince', () => {
  it('counts a message created after the given date', async () => {
    const since = new Date(Date.now() - 1000)
    const before = await countMessagesSince(since)

    await createMessage('ceiling-counted')

    expect(await countMessagesSince(since)).toBe(before + 1)
  })

  it('keeps counting a message moved to the trash', async () => {
    const since = new Date(Date.now() - 1000)
    const doc = await createMessage('ceiling-trashed')
    const before = await countMessagesSince(since)

    await payload.update({
      collection: 'messages',
      data: { deletedAt: new Date().toISOString() },
      id: doc.id,
    })

    expect(await countMessagesSince(since)).toBe(before)
    expect(before).toBeGreaterThanOrEqual(1)
  })

  it('counts nothing for a date in the future', async () => {
    await createMessage('ceiling-future')

    expect(await countMessagesSince(new Date(Date.now() + 60 * 60 * 1000))).toBe(0)
  })
})
