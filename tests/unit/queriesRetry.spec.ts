import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

import { getPayloadClient } from '@/lib/payload'
import { isPreview } from '@/lib/preview'
import * as queries from '@/lib/queries'
import { createContactMessage } from '@/lib/queries/messages'

/**
 * A site read that fails is tried once more (plan 042). Payload is mocked;
 * `unstable_cache` is a passthrough that records each call to the cached
 * function, so a retry made inside it, instead of around it, shows.
 */

const { cachedCalls } = vi.hoisted(() => ({ cachedCalls: [] as unknown[][] }))

vi.mock('next/cache', () => ({
  unstable_cache:
    (fetch: (...args: unknown[]) => unknown, keys: string[]) =>
    (...args: unknown[]) => {
      cachedCalls.push([keys[0], ...args])

      return fetch(...args)
    },
}))
vi.mock('@/lib/payload', () => ({ getPayloadClient: vi.fn() }))
vi.mock('@/lib/preview', () => ({ isPreview: vi.fn() }))
vi.mock('@/hooks/notifyNewMessage', () => ({
  NOTIFY_AFTER_COMMIT: 'notifyAfterCommit',
  sendNewMessageNotification: vi.fn(),
}))

const TX = 'tx-1'
/** Every database read, `find` and `findGlobal` alike. */
const query = vi.fn()
const payload = {
  count: vi.fn(),
  create: vi.fn(),
  db: {
    beginTransaction: vi.fn(),
    commitTransaction: vi.fn(),
    rollbackTransaction: vi.fn(),
    sessions: { [TX]: { db: { execute: vi.fn() } } },
  },
  find: query,
  findGlobal: query,
}

const DOC = { id: 1, slug: 'alpha' }
const GLOBAL = { id: 2 }
const REDIRECT = { from: '/old', id: 3, to: { type: 'custom', url: '/fr/new' } }

const answer = async (args: { collection?: string; select?: unknown }) => {
  if (!args.collection) return GLOBAL
  if (args.collection === 'redirects') return { docs: [REDIRECT] }

  return { docs: [DOC] }
}

type Read = {
  name: keyof typeof queries
  run: () => Promise<unknown>
  data: unknown
  empty: null | []
  /** The `unstable_cache` keys a successful call goes through, in order. */
  cached: string[]
  /** Skills, testimonials and redirects have no drafts. */
  previewReads: 0 | 1
}

const global = (name: Read['name'], run: Read['run'], key: string): Read => ({
  cached: [key],
  data: GLOBAL,
  empty: null,
  name,
  previewReads: 1,
  run,
})

const list = (
  name: Read['name'],
  run: Read['run'],
  key: string,
  previewReads: 0 | 1 = 1,
): Read => ({
  cached: [key],
  data: [DOC],
  empty: [],
  name,
  previewReads,
  run,
})

const reads: Read[] = [
  global('getGlobalSettings', () => queries.getGlobalSettings('en'), 'settings'),
  global('getHero', () => queries.getHero('en'), 'hero'),
  global('getAbout', () => queries.getAbout('en'), 'about'),
  global('getContact', () => queries.getContact('en'), 'contact'),
  global('getNavigation', () => queries.getNavigation('en'), 'navigation'),
  global('getFooter', () => queries.getFooter('en'), 'footer'),
  global('getSectionsVisibility', () => queries.getSectionsVisibility('en'), 'sections-visibility'),
  global('getSectionsContent', () => queries.getSectionsContent('en'), 'sections-content'),
  list('getAllProjects', () => queries.getAllProjects('en'), 'projects:all'),
  list('getExperiences', () => queries.getExperiences('en'), 'experiences:all'),
  list('getSkills', () => queries.getSkills('en'), 'skills:all', 0),
  list('getEducation', () => queries.getEducation('en'), 'education:all'),
  list('getTestimonials', () => queries.getTestimonials('en'), 'testimonials:all', 0),
  list('getJournalEntries', () => queries.getJournalEntries('en', 'travel'), 'journal:all'),
  {
    cached: ['projects:slugs', 'projects:one'],
    data: DOC,
    empty: null,
    name: 'getProject',
    previewReads: 1,
    run: () => queries.getProject('alpha', 'en'),
  },
  {
    cached: ['journal:slugs', 'journal:one'],
    data: DOC,
    empty: null,
    name: 'getJournalEntry',
    previewReads: 1,
    run: () => queries.getJournalEntry('alpha', 'en'),
  },
  {
    cached: ['redirects:all'],
    data: '/fr/new',
    empty: null,
    name: 'getRedirectDestination',
    previewReads: 0,
    run: () => queries.getRedirectDestination('/fr/old'),
  },
]

/** Runs a read to the end, through whatever delay it waits. */
const settle = async <T>(run: () => Promise<T>): Promise<T> => {
  const result = run()
  await vi.runAllTimersAsync()

  return result
}

let consoleError: ReturnType<typeof vi.spyOn>

beforeEach(() => {
  vi.useFakeTimers()
  cachedCalls.length = 0
  consoleError = vi.spyOn(console, 'error').mockImplementation(() => undefined)
  vi.mocked(getPayloadClient).mockResolvedValue(payload as never)
  vi.mocked(isPreview).mockResolvedValue(false)
  query.mockImplementation(answer)
})

afterEach(() => {
  vi.useRealTimers()
})

it('covers every read exported by lib/queries', () => {
  expect(reads.map((read) => read.name).sort()).toEqual(Object.keys(queries).sort())
  expect(reads).toHaveLength(17)
})

describe.each(reads)('$name', ({ cached, data, empty, previewReads, run }) => {
  it('recovers from a first database failure, silently', async () => {
    query.mockRejectedValueOnce(new Error('connection lost'))

    expect(await settle(run)).toEqual(data)

    expect(consoleError).not.toHaveBeenCalled()
    expect(isPreview).toHaveBeenCalledTimes(previewReads)
  })

  it('retries around the cached function, with the same arguments', async () => {
    query.mockRejectedValueOnce(new Error('connection lost'))

    await settle(run)

    // The failed call is made again from outside, then the read goes on.
    expect(cachedCalls.map(([key]) => key)).toEqual([cached[0], ...cached])
    expect(cachedCalls[1]).toEqual(cachedCalls[0])
  })

  it('is empty after two failures, logging the second error only', async () => {
    const second = new Error('still down')
    query.mockRejectedValueOnce(new Error('connection lost')).mockRejectedValueOnce(second)

    expect(await settle(run)).toEqual(empty)

    // Two attempts and no third, which would have succeeded.
    expect(query).toHaveBeenCalledTimes(2)
    expect(consoleError).toHaveBeenCalledTimes(1)
    expect(consoleError).toHaveBeenCalledWith(expect.any(String), second)
    expect(isPreview).toHaveBeenCalledTimes(previewReads)
  })
})

describe.each([
  { key: 'projects', name: 'getProject' as const },
  { key: 'journal', name: 'getJournalEntry' as const },
])('$name, once the slug list is read', ({ key, name }) => {
  const run = (): Promise<unknown> => queries[name]('alpha', 'en')

  it('gives the document lookup its own retry', async () => {
    query.mockImplementationOnce(answer).mockRejectedValueOnce(new Error('connection lost'))

    expect(await settle(run)).toEqual(DOC)

    expect(cachedCalls.map(([name]) => name)).toEqual([`${key}:slugs`, `${key}:one`, `${key}:one`])
    expect(consoleError).not.toHaveBeenCalled()
    expect(isPreview).toHaveBeenCalledTimes(1)
  })

  it('retries the lookup even after the list needed its own retry', async () => {
    query
      .mockRejectedValueOnce(new Error('connection lost'))
      .mockImplementationOnce(answer)
      .mockRejectedValueOnce(new Error('connection lost again'))

    expect(await settle(run)).toEqual(DOC)

    expect(query).toHaveBeenCalledTimes(4)
    expect(consoleError).not.toHaveBeenCalled()
  })

  it('is null when the lookup fails twice, logging once', async () => {
    const second = new Error('still down')
    query
      .mockImplementationOnce(answer)
      .mockRejectedValueOnce(new Error('connection lost'))
      .mockRejectedValueOnce(second)

    expect(await settle(run)).toBeNull()

    expect(query).toHaveBeenCalledTimes(3)
    expect(consoleError).toHaveBeenCalledTimes(1)
    expect(consoleError).toHaveBeenCalledWith(expect.any(String), second)
  })
})

describe('createContactMessage', () => {
  it('never attempts its write twice, or the message could be sent twice', async () => {
    payload.db.beginTransaction.mockResolvedValue(TX)
    payload.db.rollbackTransaction.mockResolvedValue(undefined)
    payload.count.mockResolvedValue({ totalDocs: 0 })
    payload.create.mockRejectedValueOnce(new Error('connection lost')).mockResolvedValue({ id: 1 })

    const input = { email: 'visitor@example.com', message: 'Hello there', name: 'Visitor' }

    expect(await settle(() => createContactMessage(input, 'sender-a'))).toBe('error')
    expect(payload.create).toHaveBeenCalledTimes(1)
  })
})
