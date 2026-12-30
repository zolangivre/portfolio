import { describe, expect, it } from 'vitest'

import { pageColorField } from '@/fields/shared'
import { palette } from '@/lib/theme/palette'

/** The « Couleur de la page » field of projects and journal entries. */

describe('pageColorField', () => {
  it('is an optional select of the tested palette, in the sidebar, with swatches', () => {
    const field = pageColorField()

    expect(field).toMatchObject({
      admin: {
        components: { Field: '/components/admin/ColorSwatchSelect#ColorSwatchSelect' },
        description:
          'Facultative. Toute la page prend cette couleur, avec un halo derrière l’image ; vide, elle garde la couleur et le fond du site.',
        position: 'sidebar',
      },
      label: 'Couleur de la page',
      name: 'accentColor',
      options: palette.map(({ key, label }) => ({ label, value: key })),
      type: 'select',
    })
  })

  // Empty means "the site's colour", and one colour serves both languages.
  it('is neither required, localized nor prefilled', () => {
    const field = pageColorField() as unknown as Record<string, unknown>

    expect(field.required).toBeFalsy()
    expect(field.localized).toBeFalsy()
    expect(field.defaultValue).toBeUndefined()
  })

  // Payload mutates fields while sanitizing: two collections can't share one.
  it('gives each collection its own object', () => {
    const first = pageColorField()
    const second = pageColorField()

    expect(first).not.toBe(second)
    expect(first.admin).not.toBe(second.admin)
  })
})
