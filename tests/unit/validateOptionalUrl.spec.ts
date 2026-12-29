import { describe, expect, it } from 'vitest'

import { validateOptionalUrl } from '@/fields/shared'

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
