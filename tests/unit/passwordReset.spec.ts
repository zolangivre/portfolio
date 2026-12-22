import { afterEach, describe, expect, it, vi } from 'vitest'

import type { PayloadRequest } from 'payload'

import { adminOrigin, resetPasswordEmailHTML } from '@/lib/passwordReset'

afterEach(() => vi.unstubAllEnvs())

describe('adminOrigin', () => {
  const site = 'https://www.site.test'

  it.each([
    ['the site URL in production', { NEXT_PUBLIC_SITE_URL: site, VERCEL_ENV: 'production' }, site],
    ['the site URL without its trailing slash', { NEXT_PUBLIC_SITE_URL: `${site}/` }, site],
    [
      'the branch address on a preview, not production’s',
      {
        NEXT_PUBLIC_SITE_URL: site,
        VERCEL_BRANCH_URL: 'site-git-staging.vercel.app',
        VERCEL_ENV: 'preview',
        VERCEL_URL: 'site-abc123.vercel.app',
      },
      'https://site-git-staging.vercel.app',
    ],
    [
      'the deployment address on a preview without a branch one',
      { VERCEL_ENV: 'preview', VERCEL_URL: 'site-abc123.vercel.app' },
      'https://site-abc123.vercel.app',
    ],
    ['localhost when nothing is set', {}, 'http://localhost:3000'],
  ])('is %s', (_, env, expected) => {
    expect(adminOrigin(env)).toBe(expected)
  })
})

describe('resetPasswordEmailHTML', () => {
  it('links to this deployment’s admin, whatever Host the request claims', () => {
    vi.stubEnv('NEXT_PUBLIC_SITE_URL', 'https://site.test')
    vi.stubEnv('VERCEL_ENV', 'production')
    const req = {
      headers: new Headers({ host: 'evil.test' }),
      t: (key: string) => key,
    } as unknown as PayloadRequest

    const html = resetPasswordEmailHTML({ req, token: 'abc123' })

    expect(html).toContain('href="https://site.test/admin/reset/abc123"')
    expect(html).not.toContain('evil.test')
  })
})
