import { createHmac } from 'node:crypto'
import { BlockList, isIP } from 'node:net'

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
 * - IPv6 addresses count per /48: a home connection often gets many /64s and
 *   a whole /48 costs next to nothing, so a narrower key would let one visitor
 *   rotate through thousands of them. The cost is that visitors of the same
 *   /48 share one limit, which hardly ever happens at a portfolio's volume.
 */

/**
 * The addresses Cloudflare connects from, copied on 2026-12-21 from
 * https://www.cloudflare.com/ips-v4 and https://www.cloudflare.com/ips-v6.
 * A range missing here opens no hole: its visitors are counted by the address
 * of the Cloudflare server they came through instead of their own.
 */
const CLOUDFLARE_RANGES = [
  '173.245.48.0/20',
  '103.21.244.0/22',
  '103.22.200.0/22',
  '103.31.4.0/22',
  '141.101.64.0/18',
  '108.162.192.0/18',
  '190.93.240.0/20',
  '188.114.96.0/20',
  '197.234.240.0/22',
  '198.41.128.0/17',
  '162.158.0.0/15',
  '104.16.0.0/13',
  '104.24.0.0/14',
  '172.64.0.0/13',
  '131.0.72.0/22',
  '2400:cb00::/32',
  '2606:4700::/32',
  '2803:f800::/32',
  '2405:b500::/32',
  '2405:8100::/32',
  '2a06:98c0::/29',
  '2c0f:f248::/32',
]

const family = (address: string) => (isIP(address) === 6 ? 'ipv6' : 'ipv4')

const cloudflare = new BlockList()

for (const range of CLOUDFLARE_RANGES) {
  const [network, bits] = range.split('/')
  cloudflare.addSubnet(network, Number(bits), family(network))
}

/** An IPv4 client seen through an IPv6 socket (::ffff:203.0.113.7), as IPv4. */
function unmapped(address: string): string {
  return /^::ffff:(\d{1,3}(?:\.\d{1,3}){3})$/i.exec(address)?.[1] ?? address
}

/** The first valid address of a header, which may hold a comma-separated list. */
function firstAddress(header: string | null): string | null {
  const entries = header?.split(',').map((entry) => entry.trim()) ?? []

  return entries.find((entry) => isIP(entry) !== 0) ?? null
}

export interface ClientSource {
  address: string | null
  /** How the request reached Vercel. 'none': no address that can be trusted. */
  via: 'cloudflare' | 'direct' | 'none'
}

/**
 * The visitor's address, and how the request got here.
 *
 * Vercel overwrites `x-forwarded-for` with the address that connects to it,
 * so a client can't forge it there; anywhere else these headers are whatever
 * the client sent, so they're ignored and every request shares one key.
 *
 * Behind the Cloudflare proxy that address can be a Cloudflare server's, and
 * the visitor's own is in `cf-connecting-ip`. That header is believed only
 * when the connection does come from Cloudflare: otherwise the client may
 * have written it.
 *
 * A Cloudflare Worker connects from those ranges too and can set
 * `cf-connecting-ip` itself, but Cloudflare marks its requests with
 * `cf-worker`. No visitor comes through one, so they all share the key of
 * requests without an address.
 */
export function clientSource(
  headers: Pick<Headers, 'get' | 'has'>,
  env: Record<string, string | undefined> = process.env,
): ClientSource {
  const seen = env.VERCEL
    ? (firstAddress(headers.get('x-forwarded-for')) ?? firstAddress(headers.get('x-real-ip')))
    : null

  if (!seen) {
    return { address: null, via: 'none' }
  }

  const peer = unmapped(seen)

  if (!cloudflare.check(peer, family(peer))) {
    return { address: seen, via: 'direct' }
  }

  if (headers.has('cf-worker')) {
    return { address: null, via: 'none' }
  }

  const visitor = headers.get('cf-connecting-ip')?.trim() ?? ''

  return { address: isIP(visitor) ? visitor : seen, via: 'cloudflare' }
}

/** The visitor's address alone, null when there is none to trust. */
export function clientAddress(
  headers: Pick<Headers, 'get' | 'has'>,
  env: Record<string, string | undefined> = process.env,
): string | null {
  return clientSource(headers, env).address
}

/** The part of an address that identifies one visitor: all of IPv4, the /48 of IPv6. */
export function addressPrefix(address: string): string {
  const value = unmapped(address.trim().toLowerCase())

  if (!value.includes(':')) {
    return value
  }

  // Drop a zone id (fe80::1%eth0), then expand `::` so the first three groups
  // can be read.
  const [head, tail] = value.split('%')[0].split('::')
  const left = head ? head.split(':') : []
  const right = tail ? tail.split(':') : []
  const groups =
    tail === undefined
      ? left
      : [...left, ...Array(8 - left.length - right.length).fill('0'), ...right]

  return groups
    .slice(0, 3)
    .map((group) => group.replace(/^0+(?=.)/, ''))
    .join(':')
}

/** The key stored on a message and counted by the per-client limit. */
export function contactClientKey(address: string | null, now: Date, secret: string): string {
  const day = now.toISOString().slice(0, 10)
  const who = address ? addressPrefix(address) : 'unknown'

  return createHmac('sha256', secret).update(`contact:${day}:${who}`).digest('hex').slice(0, 32)
}
