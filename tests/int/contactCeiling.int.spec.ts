import { randomUUID } from 'node:crypto'

import { getPayload, type Payload, type TypedUser } from 'payload'
import { afterAll, afterEach, beforeAll, describe, expect, it, vi } from 'vitest'

import { CONTACT_LIMITS, countMessagesSince, createContactMessage } from '@/lib/queries/messages'
import configPromise from '@/payload.config'

/**
 * The contact form's limits against the real database: per visitor first,
 * every visitor together as a backstop, counted inside one locked
 * transaction, and refused (not waved through) when counting fails.
 */

const config = await configPromise
const EMAIL = 'ceiling@test.local'

let payload: Payload
let editor: TypedUser

/** A sender key no other test, or earlier run, has used. */
const newSender = () => `test-${randomUUID()}`

const input = (label: string) => ({ email: EMAIL, message: label, name: label })

/** Straight into the table, as the server action would have, without the limits. */
const seedMessage = (label: string, senderKey = newSender()) =>
  payload.create({ collection: 'messages', data: { ...input(label), senderKey } })

const windowStart = () => new Date(Date.now() - CONTACT_LIMITS.global.windowMs)

const savedFrom = async (senderKey: string) =>
  (
    await payload.count({
      collection: 'messages',
      trash: true,
      where: { senderKey: { equals: senderKey } },
    })
  ).totalDocs

beforeAll(async () => {
  payload = await getPayload({ config })

  const user = await payload.create({
    collection: 'users',
    data: { email: 'ceiling-editor@test.local', password: 'ceiling-editor' },
  })
  editor = { ...user, collection: 'users' } as TypedUser
})

// Every message of a test is gone before the next one, so each starts with
// room under the global ceiling.
afterEach(async () => {
  vi.restoreAllMocks()
  vi.unstubAllEnvs()
  vi.unstubAllGlobals()
  await payload.delete({ collection: 'messages', trash: true, where: { email: { equals: EMAIL } } })
})

afterAll(async () => {
  if (editor) {
    await payload.delete({ collection: 'users', id: editor.id }).catch(() => undefined)
  }
  await payload?.destroy()
})

describe('countMessagesSince', () => {
  it('counts a message created after the given date', async () => {
    const since = new Date(Date.now() - 1000)
    const before = await countMessagesSince(since)

    await seedMessage('ceiling-counted')

    expect(await countMessagesSince(since)).toBe(before + 1)
  })

  it('keeps counting a message moved to the trash', async () => {
    const since = new Date(Date.now() - 1000)
    const doc = await seedMessage('ceiling-trashed')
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
    await seedMessage('ceiling-future')

    expect(await countMessagesSince(new Date(Date.now() + 60 * 60 * 1000))).toBe(0)
  })

  it('counts one sender’s messages only when given their key', async () => {
    const sender = newSender()
    const since = new Date(Date.now() - 1000)

    await seedMessage('ceiling-mine', sender)
    await seedMessage('ceiling-mine', sender)
    await seedMessage('ceiling-other')

    expect(await countMessagesSince(since, { senderKey: sender })).toBe(2)
  })
})

describe('createContactMessage', () => {
  it('stores the sender key with the message, hidden from an editor', async () => {
    const sender = newSender()

    expect(await createContactMessage(input('ceiling-key'), sender)).toBe('created')

    const [stored] = (
      await payload.find({ collection: 'messages', where: { senderKey: { equals: sender } } })
    ).docs
    expect(stored?.senderKey).toBe(sender)

    const seenByEditor = await payload.find({
      collection: 'messages',
      overrideAccess: false,
      user: editor,
      where: { id: { equals: stored?.id } },
    })
    expect(seenByEditor.docs[0]).toBeDefined()
    expect(seenByEditor.docs[0]).not.toHaveProperty('senderKey')
  })

  it('refuses one visitor past their limit, and lets another visitor through', async () => {
    const spammer = newSender()

    for (let i = 0; i < CONTACT_LIMITS.perClient.max; i++) {
      expect(await createContactMessage(input(`ceiling-spam-${i}`), spammer)).toBe('created')
    }

    expect(await createContactMessage(input('ceiling-spam-over'), spammer)).toBe('sender-limited')
    expect(await savedFrom(spammer)).toBe(CONTACT_LIMITS.perClient.max)

    // The old global ceiling of 10 would have locked this visitor out too.
    expect(await createContactMessage(input('ceiling-visitor'), newSender())).toBe('created')
  })

  it('keeps counting a visitor’s messages moved to the trash', async () => {
    const spammer = newSender()

    for (let i = 0; i < CONTACT_LIMITS.perClient.max; i++) {
      await seedMessage(`ceiling-trash-${i}`, spammer)
    }

    await payload.update({
      collection: 'messages',
      data: { deletedAt: new Date().toISOString() },
      where: { senderKey: { equals: spammer } },
    })

    expect(await createContactMessage(input('ceiling-trash-over'), spammer)).toBe('sender-limited')
  })

  it('refuses everyone once the global ceiling is reached', async () => {
    const already = await countMessagesSince(windowStart())

    // Spread over many senders, each under their own limit.
    for (let i = already; i < CONTACT_LIMITS.global.max; i++) {
      await seedMessage(`ceiling-flood-${i}`)
    }

    const visitor = newSender()

    expect(await createContactMessage(input('ceiling-flood-over'), visitor)).toBe('rate-limited')
    expect(await savedFrom(visitor)).toBe(0)
  })

  it('lets exactly the limit through when one visitor sends a burst in parallel', async () => {
    const spammer = newSender()
    const burst = CONTACT_LIMITS.perClient.max + 3

    const results = await Promise.all(
      Array.from({ length: burst }, (_, i) =>
        createContactMessage(input(`ceiling-burst-${i}`), spammer),
      ),
    )

    expect(results.filter((result) => result === 'created')).toHaveLength(
      CONTACT_LIMITS.perClient.max,
    )
    expect(results.filter((result) => result === 'sender-limited')).toHaveLength(3)
    expect(await savedFrom(spammer)).toBe(CONTACT_LIMITS.perClient.max)
  })

  it('sends the notification outside the lock, so a slow Resend holds up nobody', async () => {
    vi.stubEnv('RESEND_API_KEY', 're_test')
    vi.stubEnv('CONTACT_NOTIFICATION_FROM', 'portfolio@test.local')
    vi.stubEnv('CONTACT_NOTIFICATION_TO', 'owner@test.local')

    let answerResend!: () => void
    const hungResend = new Promise<Response>((resolve) => {
      answerResend = () => resolve(new Response('{}'))
    })
    const fetchMock = vi.fn().mockReturnValueOnce(hungResend).mockResolvedValue(new Response('{}'))
    vi.stubGlobal('fetch', fetchMock)

    const first = createContactMessage(input('ceiling-slow-mail'), newSender())
    await vi.waitFor(() => expect(fetchMock).toHaveBeenCalledOnce())

    // The first visitor is still waiting on Resend. Were the lock held through
    // the email, this one would wait out the lock timeout and get 'error'.
    const startedAt = Date.now()
    expect(await createContactMessage(input('ceiling-next-visitor'), newSender())).toBe('created')
    expect(Date.now() - startedAt).toBeLessThan(2000)

    answerResend()
    expect(await first).toBe('created')
  })

  it('fails closed when counting throws, and releases the lock', async () => {
    const visitor = newSender()
    vi.spyOn(console, 'error').mockImplementation(() => undefined)
    vi.spyOn(payload, 'count').mockRejectedValueOnce(new Error('connection lost'))

    expect(await createContactMessage(input('ceiling-count-fails'), visitor)).toBe('error')
    expect(await savedFrom(visitor)).toBe(0)

    // Rolled back, not left holding the lock: the next message goes through.
    expect(await createContactMessage(input('ceiling-after-failure'), visitor)).toBe('created')
  })
})
