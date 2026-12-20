import { createHmac } from 'node:crypto'

/**
 * Who a contact message comes from, for the per-visitor limit, without
 * storing who they are: the message keeps a keyed hash of the visitor's
 * address, never the address itself.
 *
 * - Keyed with PAYLOAD_SECRET (an HMAC, not a bare hash): the IPv4 space is
 *   small enough to hash in full, so a bare SHA-256 of an address could be
 *   reversed by anyone who reads the table.
 * - Salted with the UTC day: the same visitor gets a new key every day, so
 *   the keys can't link their messages across days. The cost is that a
 *   window straddling midnight starts the count over, letting one visitor
 *   through twice the per-client limit once a day; the global ceiling still
 *   holds.
 * - IPv6 addresses count per /64: a single connection usually gets a whole
 *   /64, so counting the full address would let one visitor rotate through
 *   billions of keys.
 */

/**
 * The visitor's address as the host reports it. On Vercel, `x-forwarded-for`
 * is set by the platform (a value sent by the client is overwritten), so its
 * first entry is the real client. Null when there is none (a local server
 * reached directly): those requests share one key.
 */
export function clientAddress(headers: Pick<Headers, 'get'>): string | null {
  const forwarded = headers.get('x-forwarded-for')?.split(',')[0]?.trim()

  return forwarded || headers.get('x-real-ip')?.trim() || null
}

/** The part of an address that identifies one visitor: all of IPv4, the /64 of IPv6. */
export function addressPrefix(address: string): string {
  const value = address.trim().toLowerCase()

  if (!value.includes(':')) {
    return value
  }

  // An IPv4 client seen through an IPv6 socket.
  const mapped = /^::ffff:(\d{1,3}(?:\.\d{1,3}){3})$/.exec(value)

  if (mapped) {
    return mapped[1]
  }

  // Drop a zone id (fe80::1%eth0), then expand `::` so the first four groups
  // can be read.
  const [head, tail] = value.split('%')[0].split('::')
  const left = head ? head.split(':') : []
  const right = tail ? tail.split(':') : []
  const groups =
    tail === undefined
      ? left
      : [...left, ...Array(8 - left.length - right.length).fill('0'), ...right]

  return groups
    .slice(0, 4)
    .map((group) => group.replace(/^0+(?=.)/, ''))
    .join(':')
}

/** The key stored on a message and counted by the per-client limit. */
export function contactClientKey(address: string | null, now: Date, secret: string): string {
  const day = now.toISOString().slice(0, 10)
  const who = address ? addressPrefix(address) : 'unknown'

  return createHmac('sha256', secret).update(`contact:${day}:${who}`).digest('hex').slice(0, 32)
}
