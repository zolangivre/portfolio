import type { CollectionAfterChangeHook, Payload, PayloadRequest } from 'payload'

/**
 * Emails a notification when the contact form produces a new message.
 *
 * Without this, a message only lands in the `messages` collection and is seen
 * whenever the admin panel is next opened. Delivery goes through Resend's HTTP
 * API rather than an SMTP adapter so it needs no extra dependency, and the
 * whole thing is inert until `RESEND_API_KEY` is set — local development and
 * any deploy without the key keep working exactly as before.
 *
 * Environment:
 *   RESEND_API_KEY             enables the hook
 *   CONTACT_NOTIFICATION_FROM  sender, on a domain verified with Resend
 *   CONTACT_NOTIFICATION_TO    recipient (defaults to Global Settings → contact email)
 */

const RESEND_ENDPOINT = 'https://api.resend.com/emails'

/**
 * Past this many messages within the hour, they're still stored but no longer
 * emailed. Real visitors never come close; a script filling the form would
 * otherwise use up the Resend quota — which also carries the admin's
 * password-reset emails — and the operator's inbox. The admin's unread list
 * still shows every message.
 */
export const MAX_NOTIFICATIONS_PER_HOUR = 20

const HOUR = 60 * 60 * 1000

/** Resend usually answers in well under a second; past this, the email is given up. */
const RESEND_TIMEOUT_MS = 5000

/**
 * Set in a create's `context` to keep the hook from sending: the contact form
 * creates its message under a lock (src/lib/queries/messages.ts) and sends the
 * notification itself once the lock is released, so a slow Resend never holds
 * up the next visitor.
 */
export const NOTIFY_AFTER_COMMIT = 'notifyAfterCommit'

function escapeHtml(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
}

export const notifyNewMessage: CollectionAfterChangeHook = async ({
  context,
  doc,
  operation,
  req,
}) => {
  if (operation === 'create' && !context?.[NOTIFY_AFTER_COMMIT]) {
    await sendNewMessageNotification(doc, req.payload, req)
  }

  return doc
}

/**
 * The email itself. Never throws. `req`, when given, keeps its queries on the
 * caller's transaction.
 */
export async function sendNewMessageNotification(
  doc: { email?: unknown; message?: unknown; name?: unknown },
  payload: Payload,
  req?: PayloadRequest,
): Promise<void> {
  const apiKey = process.env.RESEND_API_KEY

  if (!apiKey) {
    return
  }

  // A failure here must never surface to the visitor: the message is already
  // stored, so a bounced notification is an operational problem, not a failed
  // submission.
  try {
    const from = process.env.CONTACT_NOTIFICATION_FROM

    if (!from) {
      payload.logger.warn(
        'RESEND_API_KEY is set but CONTACT_NOTIFICATION_FROM is missing — skipping the contact notification.',
      )

      return
    }

    let to = process.env.CONTACT_NOTIFICATION_TO

    if (!to) {
      const settings = await payload.findGlobal({ slug: 'settings', depth: 0, req })
      to = settings?.contactEmail ?? undefined
    }

    if (!to) {
      payload.logger.warn(
        'No recipient for the contact notification (set CONTACT_NOTIFICATION_TO or a contact email in Global Settings).',
      )

      return
    }

    // Counts this message too: the one past the limit is the first not sent.
    const { totalDocs: lastHour } = await payload.count({
      collection: 'messages',
      req,
      where: { createdAt: { greater_than: new Date(Date.now() - HOUR).toISOString() } },
    })

    if (lastHour > MAX_NOTIFICATIONS_PER_HOUR) {
      // Once per burst, not once per message.
      if (lastHour === MAX_NOTIFICATIONS_PER_HOUR + 1) {
        payload.logger.warn(
          `More than ${MAX_NOTIFICATIONS_PER_HOUR} contact messages within the hour — notifications paused until the rate drops.`,
        )
      }

      return
    }

    // A line break in the subject means nothing to a mail client but noise.
    const name = String(doc.name ?? '').replace(/[\r\n]+/g, ' ')
    const email = String(doc.email ?? '')
    const message = String(doc.message ?? '')

    const response = await fetch(RESEND_ENDPOINT, {
      body: JSON.stringify({
        from,
        to: [to],
        // Replying to the notification replies to the visitor directly.
        reply_to: email,
        subject: `Nouveau message de ${name}`,
        html: [
          `<p><strong>${escapeHtml(name)}</strong> &lt;${escapeHtml(email)}&gt;</p>`,
          `<p style="white-space:pre-wrap">${escapeHtml(message)}</p>`,
        ].join(''),
        text: `${name} <${email}>\n\n${message}`,
      }),
      headers: {
        Authorization: `Bearer ${apiKey}`,
        'Content-Type': 'application/json',
      },
      method: 'POST',
      signal: AbortSignal.timeout(RESEND_TIMEOUT_MS),
    })

    if (!response.ok) {
      payload.logger.error(
        `Contact notification rejected by Resend (${response.status}): ${await response.text()}`,
      )
    }
  } catch (error) {
    payload.logger.error({ err: error }, 'Failed to send the contact notification.')
  }
}
