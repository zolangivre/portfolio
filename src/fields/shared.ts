import type { CheckboxField } from 'payload'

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
