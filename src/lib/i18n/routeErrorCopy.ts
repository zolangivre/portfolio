import type { Locale } from '../locale'

/**
 * The error page's copy, in both locales. It lives apart from the dictionary
 * (which reads it from here) because global-error.tsx, a client component
 * that receives no locale, shows both languages: importing the whole
 * dictionary would ship every string of the site with it.
 */
export const routeErrorCopy = {
  fr: {
    title: 'Une erreur est survenue.',
    description: 'Merci de réessayer dans un instant.',
    retry: 'Réessayer',
  },
  en: {
    title: 'Something went wrong.',
    description: 'Please try again in a moment.',
    retry: 'Try again',
  },
} satisfies Record<Locale, { title: string; description: string; retry: string }>
