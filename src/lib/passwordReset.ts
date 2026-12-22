import type { PayloadRequest } from 'payload'

/**
 * The admin's "Mot de passe oublié" email.
 *
 * Payload only writes a full link when it knows its own address (`serverURL`)
 * or finds the request's in the CORS / CSRF lists. None is set here, so the
 * email went out with a bare `/admin/reset/…`, which leads nowhere from a
 * mailbox. Listing the origins under `csrf` would fix the link but also decide
 * which origins may use the admin's session: one forgotten would refuse every
 * save made from it. Building the link here touches the email alone.
 */

/**
 * Where this deployment's admin lives. Read from the environment, never from
 * the request: a forged `Host` header would send the reset token elsewhere.
 *
 * A preview deployment (staging) has its own database, so a link to
 * NEXT_PUBLIC_SITE_URL could open production's admin, where the token doesn't
 * exist: it uses the address Vercel gives the branch instead.
 */
export function adminOrigin(env: Record<string, string | undefined> = process.env): string {
  const previewHost = env.VERCEL_BRANCH_URL || env.VERCEL_URL

  if (env.VERCEL_ENV === 'preview' && previewHost) {
    return `https://${previewHost}`
  }

  return (env.NEXT_PUBLIC_SITE_URL || 'http://localhost:3000').replace(/\/+$/, '')
}

/** Payload's own wording, in the admin's language, around a full link. */
export function resetPasswordEmailHTML({
  req,
  token,
}: { req?: PayloadRequest; token?: string } = {}): string {
  if (!req || !token) {
    throw new Error('The password-reset email needs a request and a token.')
  }

  const url = `${adminOrigin()}/admin/reset/${encodeURIComponent(token)}`

  return [
    `<p>${req.t('authentication:youAreReceivingResetPassword')}</p>`,
    `<p><a href="${url}">${url}</a></p>`,
    `<p>${req.t('authentication:youDidNotRequestPassword')}</p>`,
  ].join('')
}
