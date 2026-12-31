import type { CheckboxField, SelectField } from 'payload'

import { colorOptions } from '@/lib/theme/palette'

/**
 * Field definitions used by more than one collection. Each is a factory rather
 * than a shared constant: Payload mutates field objects while sanitizing the
 * config, so two collections must not point at the same one.
 */

/**
 * `validate` for a link that may stay empty: anything typed has to be a full
 * web address. Other protocols parse too (`javascript:`, or `exemple.com:8080`,
 * read as a protocol of its own), and these values end up in public links.
 */
export const validateOptionalUrl = (value: string | null | undefined): string | true => {
  if (value == null || value === '') return true

  const protocol = URL.canParse(value) ? new URL(value).protocol : null

  return protocol === 'https:' || protocol === 'http:'
    ? true
    : 'Saisissez une URL valide, protocole inclus (par exemple https://exemple.com).'
}

/** `validate` for a required link: a custom one replaces Payload's own required check. */
export const validateUrl = (value: string | null | undefined): string | true =>
  value ? validateOptionalUrl(value) : 'Saisissez une adresse (par exemple https://exemple.com).'

/** Logo tint toggle, on every collection that stores a logo. */
export const invertLogoInDarkModeField = (): CheckboxField => ({
  name: 'invertLogoInDarkMode',
  type: 'checkbox',
  label: 'Inverser le logo en mode sombre',
  defaultValue: false,
  admin: {
    description:
      'Inverse les couleurs du logo quand le site est en mode sombre. À activer pour les logos noirs ou foncés, afin qu’ils restent visibles sur le thème sombre.',
  },
})

/** A page's own colour (PageAccent), on the collections whose documents have a page. */
export const pageColorField = (): SelectField => ({
  name: 'accentColor',
  type: 'select',
  label: 'Couleur de la page',
  options: colorOptions,
  admin: {
    description:
      'Facultative. Toute la page prend cette couleur, avec un halo derrière l’image ; vide, elle garde la couleur et le fond du site.',
    position: 'sidebar',
    components: {
      Field: '/components/admin/ColorSwatchSelect#ColorSwatchSelect',
    },
  },
})
