import { getDictionary } from '@/lib/i18n/dictionary'
import { defaultLocale, locales, type Locale } from '@/lib/locale'
import { OG_CONTENT_TYPE, OG_SIZE, renderOgImage } from '@/lib/og'
import { getAllProjects, getGlobalSettings, getSectionsContent } from '@/lib/queries'
import { resolveProjectsPageCopy } from '@/lib/sectionCopy'

// Rendered on first request, then cached: a card built while the media host
// was down (text-only fallback) is rebuilt within a day, like the pages.
export const revalidate = 86400

function resolveLocale(locale: string): Locale {
  return locales.includes(locale as Locale) ? (locale as Locale) : defaultLocale
}

/** The alt text is the page's title, in its language. */
export async function generateImageMetadata({ params }: { params: { locale: string } }) {
  const locale = resolveLocale(params.locale)
  const sectionsContent = await getSectionsContent(locale)

  return [
    {
      alt: resolveProjectsPageCopy(sectionsContent?.projectsPage, getDictionary(locale).projects)
        .title,
      contentType: OG_CONTENT_TYPE,
      id: 'card',
      size: OG_SIZE,
    },
  ]
}

export default async function OpengraphImage({ params }: { params: Promise<{ locale: string }> }) {
  const locale = resolveLocale((await params).locale)
  const dictionary = getDictionary(locale)
  const [settings, sectionsContent, projects] = await Promise.all([
    getGlobalSettings(locale),
    getSectionsContent(locale),
    getAllProjects(locale),
  ])
  const content = resolveProjectsPageCopy(sectionsContent?.projectsPage, dictionary.projects)

  return renderOgImage({
    accentKey: settings?.theme?.primaryColor,
    eyebrow: content.eyebrow,
    meta: [`${projects.length} ${dictionary.projects.countSuffix}`],
    name: settings?.name,
    profession: settings?.profession,
    title: content.title,
  })
}
