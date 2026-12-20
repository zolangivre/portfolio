import { describe, expect, it } from 'vitest'

import { addressPrefix, clientAddress, contactClientKey } from '@/lib/contactClient'

const noon = new Date('2026-12-18T12:00:00.000Z')
const SECRET = 'test-secret'

describe('clientAddress', () => {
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
})

describe('addressPrefix', () => {
  it('keeps an IPv4 address whole', () => {
    expect(addressPrefix('203.0.113.7')).toBe('203.0.113.7')
  })

  it('reads an IPv4-mapped IPv6 address as IPv4', () => {
    expect(addressPrefix('::ffff:203.0.113.7')).toBe('203.0.113.7')
  })

  it.each([
    ['2001:db8:85a3:1:aaaa:bbbb:cccc:dddd', '2001:db8:85a3:1'],
    ['2001:0DB8:85a3:0001::1', '2001:db8:85a3:1'],
    ['2001:db8::1', '2001:db8:0:0'],
    ['2001:db8:85a3:1::', '2001:db8:85a3:1'],
    ['::1', '0:0:0:0'],
    ['fe80::1%eth0', 'fe80:0:0:0'],
  ])('counts %s by its /64, %s', (address, prefix) => {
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

  it('gives one IPv6 /64 a single key', () => {
    expect(key('2001:db8:85a3:1::1')).toBe(key('2001:db8:85a3:1:ffff::2'))
    expect(key('2001:db8:85a3:1::1')).not.toBe(key('2001:db8:85a3:2::1'))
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
