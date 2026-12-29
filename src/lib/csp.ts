/**
 * The Content-Security-Policy of the site's pages, built at build time by
 * next.config.ts: a short policy that is enforced, and the full one, with the
 * scripts, in Report-Only mode. This module imports nothing (next.config.ts
 * loads it by relative path, before the `@/` alias exists).
 *
 * The full policy is static, without a nonce: the pages are prerendered and the
 * proxy doesn't run on them, so there's no request to mint a nonce on. Next's
 * inline bootstrap scripts, the theme script and the JSON-LD therefore need
 * `'unsafe-inline'`. What the policy still buys is the rest: no plugin, no
 * `<base>` hijack, no form posting elsewhere, no script from a foreign origin.
 */

/**
 * Where browsers send violation reports: the Sentry project's security
 * endpoint, derived from the public DSN (`https://<key>@<host>/<project>`).
 * `null` when there's no usable DSN, as in local development and the tests.
 */
export function sentrySecurityEndpoint(
  dsn: string | undefined,
  environment: string | undefined,
): string | null {
  if (!dsn) return null

  let url: URL
  try {
    url = new URL(dsn)
  } catch {
    return null
  }

  const key = url.username
  const project = url.pathname.split('/').filter(Boolean).pop()

  if (!key || !project) return null

  const params = new URLSearchParams({ sentry_key: key })
  if (environment) params.set('sentry_environment', environment)

  return `${url.protocol}//${url.host}/api/${project}/security/?${params}`
}

/** What no page needs, whatever Vercel or Cloudflare add to it: enforced as is. */
const LOCKED_DOWN = ["object-src 'none'", "base-uri 'self'", "form-action 'self'"]

/**
 * The policy browsers apply. Framing is for the admin's Live Preview alone, on
 * the same origin. Scripts stay out until the Report-Only policy has run in
 * production: a script Cloudflare injects there would be blocked, and neither
 * staging nor the tests can show it.
 */
export const enforcedPolicy = ["frame-ancestors 'self'", ...LOCKED_DOWN].join('; ')

export function reportOnlyPolicy({
  dev,
  preview,
  reportUri,
}: {
  dev: boolean
  preview: boolean
  reportUri: string | null
}): string {
  const scriptSrc = [
    "'self'",
    "'unsafe-inline'",
    // Vercel Analytics and Speed Insights load from /_vercel in production;
    // their debug scripts (development) and a DSN-configured Speed Insights
    // come from this origin.
    'https://va.vercel-scripts.com',
    // React uses eval in development only, to rebuild server error stacks.
    ...(dev ? ["'unsafe-eval'"] : []),
    // The Vercel toolbar on preview deployments (staging).
    ...(preview ? ['https://vercel.live'] : []),
  ]

  return [
    `script-src ${scriptSrc.join(' ')}`,
    // Repeated here because the enforced policy has no report-uri.
    ...LOCKED_DOWN,
    // No frame-ancestors: browsers ignore it in a Report-Only policy. The
    // enforced header (next.config.ts) already carries it.
    ...(reportUri ? [`report-uri ${reportUri}`] : []),
  ].join('; ')
}
