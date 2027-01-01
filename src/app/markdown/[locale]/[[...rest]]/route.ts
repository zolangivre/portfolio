import { getDictionary } from '@/lib/i18n/dictionary'
import { defaultLocale, locales, type Locale } from '@/lib/locale'
import { homeMarkdown } from '@/lib/markdown/home'
import { notFoundMarkdown } from '@/lib/markdown/notFound'
import {
  getAbout,
  getAllProjects,
  getContact,
  getEducation,
  getExperiences,
  getGlobalSettings,
  getHero,
  getJournalEntries,
  getRedirectDestination,
  getSectionsContent,
  getSectionsVisibility,
  getSkills,
  getTestimonials,
} from '@/lib/queries'

/**
 * The homepage and the 404 in Markdown, for the agents that ask for it
 * (`Accept: text/markdown`). src/proxy.ts sends their requests here without
 * changing the address they see. Asked for directly, `/markdown/fr` is a
 * 404 like any unknown path: the proxy sends it to `/fr/markdown/fr`.
 */

const siteUrl = process.env.NEXT_PUBLIC_SITE_URL ?? 'http://localhost:3000'

// Cached and refreshed like the pages: see the locale layout.
export const dynamic = 'force-static'
export const revalidate = 86400

type RouteParams = { locale: string; rest?: string[] }

// The two homepages are built ahead, the unknown URLs on demand.
export function generateStaticParams(): RouteParams[] {
  return locales.map((locale) => ({ locale, rest: [] }))
}

const markdownResponse = (body: string, status = 200) =>
  new Response(body, {
    headers: { 'Content-Type': 'text/markdown; charset=utf-8', Vary: 'Accept' },
    status,
  })

/**
 * Not `permanentRedirect`: what a route handler throws is cached without its
 * tags, so a redirect deleted in the admin would stay up for a day. A header
 * only holds ASCII, and an editor may type an accent.
 */
const redirectResponse = (destination: string) =>
  new Response(null, {
    headers: { Location: destination.replace(/[^\x21-\x7e]+/g, encodeURIComponent) },
    status: 308,
  })

async function readHome(locale: Locale) {
  const [
    about,
    contact,
    education,
    experiences,
    hero,
    journal,
    projects,
    sections,
    sectionsContent,
    settings,
    skills,
    testimonials,
  ] = await Promise.all([
    getAbout(locale),
    getContact(locale),
    getEducation(locale),
    getExperiences(locale),
    getHero(locale),
    getJournalEntries(locale),
    getAllProjects(locale),
    getSectionsVisibility(locale),
    getSectionsContent(locale),
    getGlobalSettings(locale),
    getSkills(locale),
    getTestimonials(locale),
  ])

  return {
    about,
    contact,
    education,
    experiences,
    hero,
    journal,
    projects,
    sections,
    sectionsContent,
    settings,
    skills,
    testimonials,
  }
}

export async function GET(_request: Request, { params }: { params: Promise<RouteParams> }) {
  const { locale: rawLocale, rest = [] } = await params
  const isLocale = locales.includes(rawLocale as Locale)
  const locale = isLocale ? (rawLocale as Locale) : defaultLocale
  const dictionary = getDictionary(locale)

  if (isLocale && rest.length === 0) {
    return markdownResponse(
      homeMarkdown({ data: await readHome(locale), dictionary, locale, siteUrl }),
    )
  }

  // An old URL that has a redirect sends the agent on, as it does a visitor.
  const destination = await getRedirectDestination(`/${[rawLocale, ...rest].join('/')}`)

  if (destination) return redirectResponse(destination)

  return markdownResponse(notFoundMarkdown({ dictionary, locale, siteUrl }), 404)
}
