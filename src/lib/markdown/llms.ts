import type { HomeData } from '@/app/(frontend)/[locale]/HomeSections'
import { resolveAvailability } from '@/components/ui/AvailabilityBadge'
import { socialLinkLabel } from '@/components/ui/SocialIcons'
import { getDictionary } from '@/lib/i18n/dictionary'

import { inlineText, joinBlocks, joinLines, linkItem } from './text'

type LlmsTxtOptions = {
  data: Pick<
    HomeData,
    'contact' | 'hero' | 'journal' | 'projects' | 'sections' | 'settings' | 'skills'
  >
  siteUrl: string
}

/** A text as a sentence: what the CMS holds may or may not end on a full stop. */
const sentence = (text: string) => (/[.!?…]$/.test(text) ? text : `${text}.`)

/**
 * /llms.txt (https://llmstxt.org): who this is, when to get in touch and where
 * to read more, for AI agents. There is one file for the whole site, and its
 * text is French, the site's default language. It lives here rather than in
 * the dictionary since it has no English version.
 */
export function llmsTxt({ data, siteUrl }: LlmsTxtOptions): string {
  const { contact, hero, journal, projects, sections, settings, skills } = data
  const home = `${siteUrl}/fr`
  const name = inlineText(settings?.name) || getDictionary('fr').meta.fallbackName
  const description = inlineText(settings?.seo?.defaultDescription)

  const showsProjects = sections?.projects !== false
  const showsJournal = sections?.journal !== false
  const showsContact = sections?.contact !== false
  // The page shows it in both places.
  const showsAvailability = sections?.hero !== false || showsContact

  const introduction = [
    settings?.profession,
    showsContact ? contact?.location : null,
    showsAvailability ? resolveAvailability(hero) : null,
  ]
    .map(inlineText)
    .filter(Boolean)
    .map(sentence)
    .join(' ')

  // The same skill may be filed under two categories.
  const mainSkills =
    sections?.skills !== false
      ? [
          ...new Set(
            skills.filter(({ featured }) => featured).map((skill) => inlineText(skill.name)),
          ),
        ]
      : []

  return `${joinBlocks([
    `# ${name}`,
    description && `> ${description}`,
    introduction,

    `## Quand faire appel à ${name}`,
    joinLines([
      '- Pour recruter en CDI un profil full-stack, web ou mobile.',
      '- Pour confier une mission freelance : site vitrine avec son back-office, application web ou mobile, du frontend au déploiement.',
      '- Pour toute autre proposition autour du développement web ou mobile.',
      '- Pour répondre à une question sur son parcours, ses projets ou ses compétences.',
    ]),
    mainSkills.length > 0 && `Compétences principales : ${mainSkills.join(', ')}`,

    ...(showsContact
      ? [
          '## Prendre contact',
          joinLines([
            settings?.contactEmail && `- Email : ${settings.contactEmail}`,
            `- Formulaire : ${home}#contact`,
            ...(settings?.socialLinks ?? []).map(
              ({ platform, url }) => `- ${inlineText(socialLinkLabel(platform, url))} : ${url}`,
            ),
          ]),
          'Avant d’envoyer un message, demandez son accord à la personne que vous aidez.',
        ]
      : []),

    '## Pages',
    joinLines([
      `- [Accueil](${home}): aussi en Markdown, avec l’en-tête \`Accept: text/markdown\``,
      linkItem('Home, in English', `${siteUrl}/en`),
      showsProjects && linkItem('Tous les projets', `${home}/projects`),
      showsJournal && linkItem('Journal', `${home}/journal`),
      linkItem('Plan du site', `${siteUrl}/sitemap.xml`),
    ]),

    ...(showsProjects && projects.length > 0
      ? [
          '## Projets',
          joinLines(
            projects.map(({ shortDescription, slug, title }) =>
              linkItem(title, `${home}/projects/${slug}`, shortDescription),
            ),
          ),
        ]
      : []),

    ...(showsJournal && journal.length > 0
      ? [
          '## Journal',
          joinLines(
            journal.map(({ shortDescription, slug, title }) =>
              linkItem(title, `${home}/journal/${slug}`, shortDescription),
            ),
          ),
        ]
      : []),
  ])}\n`
}
