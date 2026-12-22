import { beforeEach, describe, expect, it, vi } from 'vitest'

import { addressPrefix, clientAddress, clientSource, contactClientKey } from '@/lib/contactClient'

const noon = new Date('2026-12-18T12:00:00.000Z')
const SECRET = 'test-secret'

/** A request whose x-forwarded-for is `forwarded`, claiming `claimed` in cf-connecting-ip. */
const request = (forwarded: string, claimed?: string) =>
  new Headers({
    'x-forwarded-for': forwarded,
    ...(claimed === undefined ? {} : { 'cf-connecting-ip': claimed }),
  })

const VISITOR = '198.51.100.9'

describe('clientAddress', () => {
  beforeEach(() => {
    vi.stubEnv('VERCEL', '1')
  })

  it('takes the first x-forwarded-for entry, the client', () => {
    expect(clientAddress(new Headers({ 'x-forwarded-for': ' 203.0.113.7 , 10.0.0.1' }))).toBe(
      '203.0.113.7',
    )
  })

  it('falls back to x-real-ip', () => {
    expect(clientAddress(new Headers({ 'x-real-ip': '203.0.113.7' }))).toBe('203.0.113.7')
  })

  it('is null without either header', () => {
    expect(clientAddress(new Headers())).toBeNull()
    expect(clientAddress(new Headers({ 'x-forwarded-for': ' , ' }))).toBeNull()
  })

  it('gives the visitor behind Cloudflare, not the Cloudflare server', () => {
    expect(clientAddress(request('162.158.1.1', VISITOR))).toBe(VISITOR)
  })

  it('believes no address header off Vercel', () => {
    vi.stubEnv('VERCEL', undefined)

    expect(clientAddress(request('203.0.113.7'))).toBeNull()
    expect(clientAddress(new Headers({ 'x-real-ip': '203.0.113.7' }))).toBeNull()
    expect(clientAddress(request('162.158.1.1', VISITOR))).toBeNull()
  })

  it('reads the environment it is given rather than the process one', () => {
    expect(clientAddress(request('203.0.113.7'), { NODE_ENV: 'test' })).toBeNull()
  })
})

describe('clientSource', () => {
  beforeEach(() => {
    vi.stubEnv('VERCEL', '1')
  })

  it('has no source off Vercel', () => {
    vi.stubEnv('VERCEL', undefined)

    expect(clientSource(request('203.0.113.7'))).toEqual({ address: null, via: 'none' })
  })

  it('reads the environment it is given rather than the process one', () => {
    expect(clientSource(request('203.0.113.7'), { NODE_ENV: 'test' })).toEqual({
      address: null,
      via: 'none',
    })
  })

  it('trusts no address from a Cloudflare Worker, which can write cf-connecting-ip', () => {
    const headers = request('162.158.1.1', VISITOR)
    headers.set('cf-worker', 'example.com')

    expect(clientSource(headers)).toEqual({ address: null, via: 'none' })
  })

  it('ignores cf-worker outside Cloudflare, where the client can write it', () => {
    const headers = request('203.0.113.7')
    headers.set('cf-worker', 'example.com')

    expect(clientSource(headers)).toEqual({ address: '203.0.113.7', via: 'direct' })
  })

  it.each(['203.0.113.7', '2001:db8:1::5'])(
    'keeps %s, outside Cloudflare, whatever cf-connecting-ip claims',
    (address) => {
      expect(clientSource(request(address, VISITOR))).toEqual({ address, via: 'direct' })
    },
  )

  it.each([
    ['IPv4', '162.158.1.1', VISITOR],
    ['IPv6', '2a06:98c0:3600::103', '2001:db8:85a3::1'],
    ['IPv4-mapped', '::ffff:172.64.0.1', VISITOR],
  ])('takes cf-connecting-ip from a Cloudflare %s address', (_form, edge, visitor) => {
    expect(clientSource(request(edge, visitor))).toEqual({ address: visitor, via: 'cloudflare' })
  })

  it.each([undefined, '', 'not-an-ip', '198.51.100.9, 198.51.100.10'])(
    'keeps the Cloudflare address when cf-connecting-ip is %j',
    (claimed) => {
      expect(clientSource(request('162.158.1.1', claimed)).address).toBe('162.158.1.1')
    },
  )

  // First and last address of every published range.
  it.each([
    '173.245.48.0',
    '173.245.63.255',
    '103.21.244.0',
    '103.21.247.255',
    '103.22.200.0',
    '103.22.203.255',
    '103.31.4.0',
    '103.31.7.255',
    '141.101.64.0',
    '141.101.127.255',
    '108.162.192.0',
    '108.162.255.255',
    '190.93.240.0',
    '190.93.255.255',
    '188.114.96.0',
    '188.114.111.255',
    '197.234.240.0',
    '197.234.243.255',
    '198.41.128.0',
    '198.41.255.255',
    '162.158.0.0',
    '162.159.255.255',
    '104.16.0.0',
    '104.23.255.255',
    '104.24.0.0',
    '104.27.255.255',
    '172.64.0.0',
    '172.71.255.255',
    '131.0.72.0',
    '131.0.75.255',
    '2400:cb00::',
    '2400:cb00:ffff:ffff:ffff:ffff:ffff:ffff',
    '2606:4700::',
    '2606:4700:ffff:ffff:ffff:ffff:ffff:ffff',
    '2803:f800::',
    '2803:f800:ffff:ffff:ffff:ffff:ffff:ffff',
    '2405:b500::',
    '2405:b500:ffff:ffff:ffff:ffff:ffff:ffff',
    '2405:8100::',
    '2405:8100:ffff:ffff:ffff:ffff:ffff:ffff',
    '2a06:98c0::',
    '2a06:98c7:ffff:ffff:ffff:ffff:ffff:ffff',
    '2c0f:f248::',
    '2c0f:f248:ffff:ffff:ffff:ffff:ffff:ffff',
  ])('knows %s as Cloudflare', (edge) => {
    expect(clientSource(request(edge, VISITOR))).toEqual({ address: VISITOR, via: 'cloudflare' })
  })

  // The neighbours of those ranges: trusting one would let its owner pick a key.
  it.each([
    '173.245.47.255',
    '173.245.64.0',
    '103.21.243.255',
    '103.21.248.0',
    '103.22.199.255',
    '103.22.204.0',
    '103.31.3.255',
    '103.31.8.0',
    '141.101.63.255',
    '141.101.128.0',
    '108.162.191.255',
    '108.163.0.0',
    '190.93.239.255',
    '190.94.0.0',
    '188.114.95.255',
    '188.114.112.0',
    '197.234.239.255',
    '197.234.244.0',
    '198.41.127.255',
    '198.42.0.0',
    '162.157.255.255',
    '162.160.0.0',
    '104.15.255.255',
    '104.28.0.0',
    '172.63.255.255',
    '172.72.0.0',
    '131.0.71.255',
    '131.0.76.0',
    '2400:caff::1',
    '2400:cb01::',
    '2606:46ff::1',
    '2606:4701::',
    '2803:f7ff::1',
    '2803:f801::',
    '2405:b4ff::1',
    '2405:b501::',
    '2405:80ff::1',
    '2405:8101::',
    '2a06:98bf::1',
    '2a06:98c8::',
    '2c0f:f247::1',
    '2c0f:f249::',
    '::ffff:203.0.113.7',
  ])('does not take %s for Cloudflare', (address) => {
    const source = clientSource(request(address, VISITOR))

    expect(source.via).toBe('direct')
    expect(source.address).toBe(address)
  })

  it('falls back to x-real-ip', () => {
    expect(clientSource(new Headers({ 'x-real-ip': '203.0.113.7' }))).toEqual({
      address: '203.0.113.7',
      via: 'direct',
    })
  })

  it('applies the Cloudflare rule to an address from x-real-ip too', () => {
    const headers = new Headers({ 'cf-connecting-ip': VISITOR, 'x-real-ip': '162.158.1.1' })

    expect(clientSource(headers)).toEqual({ address: VISITOR, via: 'cloudflare' })
  })

  it('skips an x-forwarded-for entry that is not an address', () => {
    expect(clientSource(request('not-an-ip, 203.0.113.7'))).toEqual({
      address: '203.0.113.7',
      via: 'direct',
    })
  })

  it('falls back to x-real-ip when no x-forwarded-for entry is an address', () => {
    const headers = new Headers({ 'x-forwarded-for': 'not-an-ip', 'x-real-ip': '203.0.113.7' })

    expect(clientSource(headers)).toEqual({ address: '203.0.113.7', via: 'direct' })
  })

  it.each<[string, Record<string, string>]>([
    ['no header at all', {}],
    ['only invalid addresses', { 'x-forwarded-for': 'nope', 'x-real-ip': 'nope' }],
    ['only cf-connecting-ip', { 'cf-connecting-ip': VISITOR }],
  ])('has no source with %s', (_case, headers) => {
    expect(clientSource(new Headers(headers))).toEqual({ address: null, via: 'none' })
  })
})

describe('addressPrefix', () => {
  it('keeps an IPv4 address whole', () => {
    expect(addressPrefix('203.0.113.7')).toBe('203.0.113.7')
  })

  it('reads an IPv4-mapped IPv6 address as IPv4', () => {
    expect(addressPrefix('::ffff:203.0.113.7')).toBe('203.0.113.7')
  })

  it.each([
    ['2001:db8:85a3:1:aaaa:bbbb:cccc:dddd', '2001:db8:85a3'],
    ['2001:0DB8:85a3:0001::1', '2001:db8:85a3'],
    ['2001:db8::1', '2001:db8:0'],
    ['2001:db8:85a3:1::', '2001:db8:85a3'],
    ['::1', '0:0:0'],
    ['fe80::1%eth0', 'fe80:0:0'],
  ])('counts %s by its /48, %s', (address, prefix) => {
    expect(addressPrefix(address)).toBe(prefix)
  })
})

describe('contactClientKey', () => {
  const key = (address: string | null, now = noon, secret = SECRET) =>
    contactClientKey(address, now, secret)

  it('is the same for one visitor all day', () => {
    expect(key('203.0.113.7', new Date('2026-12-18T00:00:01.000Z'))).toBe(
      key('203.0.113.7', new Date('2026-12-18T23:59:59.000Z')),
    )
  })

  it('changes from one day to the next, so days can’t be linked', () => {
    expect(key('203.0.113.7', new Date('2026-12-19T12:00:00.000Z'))).not.toBe(key('203.0.113.7'))
  })

  it('tells two visitors apart', () => {
    expect(key('203.0.113.7')).not.toBe(key('203.0.113.8'))
  })

  it('gives one IPv6 /48 a single key', () => {
    expect(key('2001:db8:85a3:1::1')).toBe(key('2001:db8:85a3:ffff::2'))
    expect(key('2001:db8:85a3:1::1')).not.toBe(key('2001:db8:85a4::1'))
  })

  it('depends on the secret, so the address can’t be found by hashing every IP', () => {
    expect(key('203.0.113.7', noon, 'other-secret')).not.toBe(key('203.0.113.7'))
  })

  it('never contains the address, and has a fixed length', () => {
    expect(key('203.0.113.7')).toMatch(/^[0-9a-f]{32}$/)
  })

  it('puts every request without an address under one key', () => {
    expect(key(null)).toBe(key(null))
    expect(key(null)).not.toBe(key('203.0.113.7'))
  })
})
