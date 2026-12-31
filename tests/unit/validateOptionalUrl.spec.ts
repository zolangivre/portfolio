import { describe, expect, it } from 'vitest'

import { validateOptionalUrl, validateUrl } from '@/fields/shared'

/**
 * The validation of an optional link, shared by the skill link and the three
 * product links of an experience (plan 026): nothing is fine, anything else
 * has to be a full URL, protocol included.
 */
const MESSAGE = 'Saisissez une URL valide, protocole inclus (par exemple https://exemple.com).'

describe('validateOptionalUrl', () => {
  it.each(['', null, undefined])('accepts no value (%o)', (value) => {
    expect(validateOptionalUrl(value)).toBe(true)
  })

  it.each([
    'https://exemple.com',
    'http://exemple.com/chemin?q=1',
    'https://apps.apple.com/app/id123456789',
  ])('accepts %s', (value) => {
    expect(validateOptionalUrl(value)).toBe(true)
  })

  it.each(['exemple.com', 'www.exemple.com/app', 'pas une url'])(
    'rejects %s, which has no protocol, with a message saying what to type',
    (value) => {
      expect(validateOptionalUrl(value)).toBe(MESSAGE)
    },
  )

  // They parse as URLs, but end up in a link's href on the public site.
  it.each(['javascript:alert(1)', 'data:text/html,<p>x</p>', 'exemple.com:8080', 'ftp://a.com'])(
    'rejects %s, which is not a web address',
    (value) => {
      expect(validateOptionalUrl(value)).toBe(MESSAGE)
    },
  )
})

// The `validate` of a required link (the other links of a project, plan 039):
// a custom one replaces Payload's own required check, so it refuses nothing too.
describe('validateUrl', () => {
  it.each(['', null, undefined])('rejects no value (%o) with a message', (value) => {
    expect(validateUrl(value)).toEqual(expect.any(String))
  })

  it.each(['https://exemple.com', 'http://exemple.com/chemin?q=1'])('accepts %s', (value) => {
    expect(validateUrl(value)).toBe(true)
  })

  it.each(['javascript:alert(1)', 'data:text/html,<p>x</p>', 'exemple.com', 'ftp://a.com'])(
    'rejects %s with the same message as an optional link',
    (value) => {
      expect(validateUrl(value)).toBe(MESSAGE)
    },
  )
})
