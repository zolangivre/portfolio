import type { SanitizedCollectionConfig } from 'payload'
import { generatePayloadCookie } from 'payload/shared'
import { describe, expect, it, vi } from 'vitest'

/** The admin's session cookie, as Payload writes it from the Users config. */
async function sessionCookie(vercel: string) {
  vi.stubEnv('VERCEL', vercel)
  // The config reads the environment when it's imported.
  vi.resetModules()
  const { Users } = await import('@/collections/Users')
  const auth = Users.auth as unknown as SanitizedCollectionConfig['auth']

  return generatePayloadCookie({
    collectionAuthConfig: auth,
    cookiePrefix: 'payload',
    token: 'token',
  })
}

describe('the admin session cookie', () => {
  it('is Secure on Vercel', async () => {
    expect(await sessionCookie('1')).toMatch(/; Secure\b/)
  })

  it('is not elsewhere, so Safari keeps it on http://localhost', async () => {
    expect(await sessionCookie('')).not.toMatch(/; Secure\b/)
  })
})
