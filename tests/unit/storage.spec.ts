import { describe, expect, it } from 'vitest'

import { isLocalDatabase, usesBucket } from '@/lib/storage'

/** One bucket, production's: a local database must never lead to it. */

const remote = 'postgres://u:p@ep-x.eu-central-1.aws.neon.tech/neondb?sslmode=require'
const key = { R2_ACCESS_KEY_ID: 'key' }

describe('isLocalDatabase', () => {
  it.each(['localhost', '127.0.0.1', '[::1]', 'postgres'])('knows %s', (host) => {
    expect(isLocalDatabase(`postgres://u:p@${host}:5432/portfolio`)).toBe(true)
  })

  it.each([remote, undefined, '', 'not a url'])('refuses %s', (url) => {
    expect(isLocalDatabase(url)).toBe(false)
  })
})

describe('usesBucket', () => {
  it.each(['development', 'production', undefined] as const)(
    'stays off with a local database, keys or not (%s)',
    (NODE_ENV) => {
      const env = { ...key, DATABASE_URL: 'postgres://u:p@127.0.0.1:5432/portfolio', NODE_ENV }

      expect(usesBucket(env)).toBe(false)
    },
  )

  it('is on in production', () => {
    expect(usesBucket({ ...key, DATABASE_URL: remote, NODE_ENV: 'production' })).toBe(true)
  })

  it('stays on for generate:types, which needs the fields and saves nothing', () => {
    const env = { ...key, DATABASE_URL: 'postgres://u:p@127.0.0.1:5432/portfolio' }

    expect(usesBucket(env, ['node', 'payload', 'generate:types'])).toBe(true)
    expect(usesBucket(env, ['node', 'next', 'dev'])).toBe(false)
  })

  it('is off without keys', () => {
    expect(usesBucket({ DATABASE_URL: remote, NODE_ENV: 'production' })).toBe(false)
  })
})
