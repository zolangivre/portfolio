import { getDictionary } from '@/lib/i18n/dictionary'
import { defaultLocale, locales, type Locale } from '@/lib/locale'
import { OG_CONTENT_TYPE, OG_SIZE, renderOgImage } from '@/lib/og'
import { getAllProjects, getGlobalSettings } from '@/lib/queries'

// Rendered on first request, then cached: a card built while the media host
// was down (text-only fallback) is rebuilt within a day, like the pages.
export const revalidate = 86400

function resolveLocale(locale: string): Locale {
  return locales.includes(locale as Locale) ? (locale as Locale) : defaultLocale
}

/** The alt text is the page's title, in its language. */
export function generateImageMetadata({ params }: { params: { locale: string } }) {
  return [
    {
      alt: getDictionary(resolveLocale(params.locale)).projects.pageTitle,
      contentType: OG_CONTENT_TYPE,
      id: 'card',
      size: OG_SIZE,
    },
  ]
}

export default async function OpengraphImage({ params }: { params: Promise<{ locale: string }> }) {
  const locale = resolveLocale((await params).locale)
  const { countSuffix, pageEyebrow, pageTitle } = getDictionary(locale).projects
  const [settings, projects] = await Promise.all([
    getGlobalSettings(locale),
    getAllProjects(locale),
  ])

  return renderOgImage({
    accentKey: settings?.theme?.primaryColor,
    eyebrow: pageEyebrow,
    meta: [`${projects.length} ${countSuffix}`],
    name: settings?.name,
    profession: settings?.profession,
    title: pageTitle,
  })
}
