import { describe, expect, it } from 'vitest'

import { enforcedPolicy, reportOnlyPolicy, sentrySecurityEndpoint } from '@/lib/csp'

const dsn = 'https://abc123@o42.ingest.de.sentry.io/7'
const endpoint = 'https://o42.ingest.de.sentry.io/api/7/security/?sentry_key=abc123'

describe('sentrySecurityEndpoint', () => {
  it('builds the security endpoint from a DSN', () => {
    expect(sentrySecurityEndpoint(dsn, undefined)).toBe(endpoint)
  })

  it('adds the environment when there is one', () => {
    expect(sentrySecurityEndpoint(dsn, 'production')).toBe(
      `${endpoint}&sentry_environment=production`,
    )
  })

  it('leaves out an empty environment', () => {
    expect(sentrySecurityEndpoint(dsn, '')).toBe(endpoint)
  })

  it.each([
    ['undefined', undefined],
    ['empty', ''],
    ['not a URL', 'not a url'],
    ['without key', 'https://o42.ingest.de.sentry.io/7'],
    ['without project', 'https://abc123@o42.ingest.de.sentry.io'],
    ['with an empty project', 'https://abc123@o42.ingest.de.sentry.io/'],
  ])('returns null for a DSN that is %s', (_label, value) => {
    expect(sentrySecurityEndpoint(value, 'production')).toBeNull()
  })
})

describe('enforcedPolicy', () => {
  it('locks down framing, plugins, <base> and forms, and leaves scripts alone', () => {
    expect(enforcedPolicy).toBe(
      "frame-ancestors 'self'; object-src 'none'; base-uri 'self'; form-action 'self'",
    )
  })
})

describe('reportOnlyPolicy', () => {
  const base = { dev: false, preview: false, reportUri: null }

  it('is the exact production policy without a report-uri', () => {
    expect(reportOnlyPolicy(base)).toBe(
      "script-src 'self' 'unsafe-inline' https://va.vercel-scripts.com; object-src 'none'; base-uri 'self'; form-action 'self'",
    )
  })

  it('ends with the report-uri when there is one', () => {
    expect(reportOnlyPolicy({ ...base, reportUri: endpoint })).toBe(
      "script-src 'self' 'unsafe-inline' https://va.vercel-scripts.com; object-src 'none'; base-uri 'self'; form-action 'self'; report-uri " +
        endpoint,
    )
  })

  it("allows 'unsafe-eval' in development only", () => {
    expect(reportOnlyPolicy(base)).not.toContain('unsafe-eval')
    expect(reportOnlyPolicy({ ...base, dev: true })).toContain(
      "script-src 'self' 'unsafe-inline' https://va.vercel-scripts.com 'unsafe-eval';",
    )
  })

  it('allows vercel.live in previews only', () => {
    expect(reportOnlyPolicy(base)).not.toContain('vercel.live')
    expect(reportOnlyPolicy({ ...base, preview: true })).toContain(
      "script-src 'self' 'unsafe-inline' https://va.vercel-scripts.com https://vercel.live;",
    )
  })

  it('combines both in a fixed order', () => {
    expect(reportOnlyPolicy({ ...base, dev: true, preview: true })).toContain(
      "script-src 'self' 'unsafe-inline' https://va.vercel-scripts.com 'unsafe-eval' https://vercel.live;",
    )
  })

  it('leaves frame-ancestors to the enforced header', () => {
    // Browsers ignore frame-ancestors in a Report-Only policy.
    expect(reportOnlyPolicy({ dev: true, preview: true, reportUri: endpoint })).not.toContain(
      'frame-ancestors',
    )
  })

  it('has no line break or stray space', () => {
    const policy = reportOnlyPolicy({ dev: true, preview: true, reportUri: endpoint })

    expect(policy).not.toMatch(/\n|\s{2}|^\s|\s$|;;|;$/)
  })
})
