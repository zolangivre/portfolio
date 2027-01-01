import { llmsTxt } from '@/lib/markdown/llms'
import {
  getAllProjects,
  getContact,
  getGlobalSettings,
  getHero,
  getJournalEntries,
  getSectionsVisibility,
  getSkills,
} from '@/lib/queries'

const siteUrl = process.env.NEXT_PUBLIC_SITE_URL ?? 'http://localhost:3000'

// Built once, then refreshed by the same cache tags as the pages. The interval
// is the same safety net as theirs (see the locale layout).
export const dynamic = 'force-static'
export const revalidate = 86400

export async function GET() {
  const [contact, hero, journal, projects, sections, settings, skills] = await Promise.all([
    getContact('fr'),
    getHero('fr'),
    getJournalEntries('fr'),
    getAllProjects('fr'),
    getSectionsVisibility('fr'),
    getGlobalSettings('fr'),
    getSkills('fr'),
  ])

  return new Response(
    llmsTxt({ data: { contact, hero, journal, projects, sections, settings, skills }, siteUrl }),
    { headers: { 'Content-Type': 'text/plain; charset=utf-8' } },
  )
}
