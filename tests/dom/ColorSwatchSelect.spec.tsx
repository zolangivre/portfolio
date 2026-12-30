import { cleanup, render, screen } from '@testing-library/react'
import type { ComponentProps } from 'react'
import { afterEach, describe, expect, it, vi } from 'vitest'

import { ColorSwatchSelect } from '@/components/admin/ColorSwatchSelect'
import { palette } from '@/lib/theme/palette'

/**
 * The swatches in the admin. In the sidebar of a project they would be an
 * unnamed row of dots: the field's label and description show with them.
 */

vi.mock('@payloadcms/ui', () => ({
  FieldDescription: ({ description }: { description?: string }) => <p>{description}</p>,
  FieldLabel: ({ label }: { label?: string }) => <span>{label}</span>,
  useField: () => ({ setValue: vi.fn(), value: null }),
  useTranslation: () => ({ t: () => 'Aucun' }),
}))

const label = 'Couleur de la page'
const description =
  'Facultative. Toute la page prend cette couleur, avec un halo derrière l’image ; vide, elle garde la couleur et le fond du site.'

const props = {
  field: { admin: { description }, label, name: 'accentColor', type: 'select' },
  path: 'accentColor',
} as unknown as ComponentProps<typeof ColorSwatchSelect>

afterEach(cleanup)

describe('ColorSwatchSelect', () => {
  it('names the field above its swatches', () => {
    render(<ColorSwatchSelect {...props} />)

    expect(screen.getByText(label)).toBeTruthy()
    expect(screen.getByRole('button', { name: palette[0]!.label })).toBeTruthy()
  })

  it('shows the description of the field', () => {
    render(<ColorSwatchSelect {...props} />)

    expect(screen.getByText(description)).toBeTruthy()
  })
  // A document in the trash opens read-only.
  it('locks every swatch when the field is read-only', () => {
    render(<ColorSwatchSelect {...props} readOnly />)

    for (const swatch of screen.getAllByRole<HTMLButtonElement>('button')) {
      expect(swatch.disabled).toBe(true)
    }
  })
})
