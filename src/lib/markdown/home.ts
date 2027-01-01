import type { HomeData } from '@/app/(frontend)/[locale]/HomeSections'
import { resolveAvailability } from '@/components/ui/AvailabilityBadge'
import { socialLinkLabel } from '@/components/ui/SocialIcons'
import { formatMonthRange } from '@/lib/dates'
import { resolveHomeOrder, type HomeSectionKey } from '@/lib/homeOrder'
import type { Dictionary } from '@/lib/i18n/dictionary'
import { locales, type Locale } from '@/lib/locale'
import { getMediaUrl } from '@/lib/media'
import type { LexicalContent } from '@/lib/richText'
import { resolveSectionCopy } from '@/lib/sectionCopy'
import { absoluteUrl } from '@/lib/seo'
import { groupByCategory } from '@/lib/skillGroups'
import type { Experience, Technology } from '@/payload-types'

import { richTextToMarkdown } from './richText'
import { inlineText, joinBlocks, joinLines, linkItem, markdownLink } from './text'

type HomeMarkdownOptions = {
  data: HomeData
  dictionary: Dictionary
  locale: Locale
  siteUrl: string
}

/** A rich text inside an entry, whose own heading is at level 3. */
const ENTRY_TEXT_LEVEL = 4

/** "Label : value" in French, with its non-breaking space, "Label: value" in English. */
const labelled = (locale: Locale, label: string, value: string) =>
  `${label}${locale === 'fr' ? '\u00a0' : ''}: ${value}`

const inlineList = (values: (string | null | undefined)[], separator: string) =>
  values.map(inlineText).filter(Boolean).join(separator)

/** The arrows of the site's links mean nothing in a text. */
const withoutArrow = (label: string) => label.replace(/\s*[→↗]$/, '')

/**
 * The homepage for an agent that asks for Markdown: the sections the page
 * shows, in the same order and from the same data (see HomeSections). Every
 * project and journal entry is listed, where the page keeps to a few.
 */
export function homeMarkdown({ data, dictionary, locale, siteUrl }: HomeMarkdownOptions): string {
  const {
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
  } = data
  const home = `${siteUrl}/${locale}`
  const name = inlineText(settings?.name) || dictionary.meta.fallbackName
  const isShown = (key: HomeSectionKey | 'hero') => sections?.[key] !== false

  const section = (
    copy: { description?: LexicalContent | null; title: string },
    ...content: (string | null | undefined | false)[]
  ) =>
    joinBlocks([`## ${inlineText(copy.title)}`, richTextToMarkdown(copy.description), ...content])

  const technologiesLine = (technologies: (number | Technology | null)[] | null | undefined) => {
    const names = inlineList(
      // A technology in the trash comes back as null.
      (technologies ?? []).map((entry) => (entry && typeof entry === 'object' ? entry.name : null)),
      ', ',
    )

    return names && labelled(locale, dictionary.markdown.technologiesLabel, names)
  }

  const productItem = (product: NonNullable<Experience['products']>[number]) => {
    const links = [
      { label: dictionary.experience.appStoreLabel, url: product.appStore },
      { label: dictionary.experience.googlePlayLabel, url: product.googlePlay },
      { label: dictionary.experience.productSiteLabel, url: product.website },
    ].flatMap(({ label, url }) => (url ? [markdownLink(withoutArrow(label), url)] : []))
    const summary = inlineText(product.summary)
    const details = [summary, links.join(', ')].filter(Boolean).join(' ')

    return `- ${[inlineText(product.name), details].filter(Boolean).join(': ')}`
  }

  const resumeCta = hero?.resumeCta
  const resumeUrl = absoluteUrl(getMediaUrl(resumeCta?.file), siteUrl)
  const location = inlineText(contact?.location)

  // Read only for the sections that show.
  const render: Record<HomeSectionKey, () => string | null> = {
    projects: () =>
      section(
        resolveSectionCopy(sectionsContent?.projects, dictionary.projects),
        projects.length > 0
          ? joinLines(
              projects.flatMap((project) => {
                const technologies = technologiesLine(project.technologies)

                return [
                  linkItem(
                    project.title,
                    `${home}/projects/${project.slug}`,
                    project.shortDescription,
                  ),
                  technologies && `  ${technologies}`,
                ]
              }),
            )
          : dictionary.projects.emptyState,
      ),
    experience: () =>
      section(
        resolveSectionCopy(sectionsContent?.experience, dictionary.experience),
        ...(experiences.length > 0
          ? experiences.flatMap((experience) => {
              const company = typeof experience.company === 'object' ? experience.company : null

              return [
                `### ${inlineList([experience.position, company?.name || dictionary.experience.fallbackCompany], ' — ')}`,
                inlineList(
                  [
                    formatMonthRange(
                      experience.startDate,
                      experience.endDate,
                      locale,
                      dictionary.experience.present,
                    ),
                    experience.employmentType,
                    experience.location,
                  ],
                  ' · ',
                ),
                inlineText(company?.description),
                joinLines((experience.products ?? []).map(productItem)),
                richTextToMarkdown(experience.description, ENTRY_TEXT_LEVEL),
                technologiesLine(experience.technologies),
              ]
            })
          : [dictionary.experience.emptyState]),
      ),
    education: () =>
      section(
        resolveSectionCopy(sectionsContent?.education, dictionary.education),
        ...(education.length > 0
          ? education.flatMap((entry) => {
              const school = typeof entry.school === 'object' ? entry.school : null

              return [
                `### ${inlineList([entry.degree, school?.name || dictionary.education.fallbackSchool], ' — ')}`,
                inlineList(
                  [
                    formatMonthRange(
                      entry.startDate,
                      entry.endDate,
                      locale,
                      dictionary.experience.present,
                    ),
                    entry.location,
                  ],
                  ' · ',
                ),
                inlineText(school?.description),
                inlineText(entry.fieldOfStudy),
                richTextToMarkdown(entry.description, ENTRY_TEXT_LEVEL),
              ]
            })
          : [dictionary.education.emptyState]),
      ),
    skills: () =>
      section(
        resolveSectionCopy(sectionsContent?.skills, dictionary.skills),
        skills.length > 0
          ? joinLines(
              groupByCategory(skills).map(({ category, skills: own }) => {
                const names = inlineList(
                  own.map((skill) => skill.name),
                  ', ',
                )

                return `- ${labelled(locale, inlineText(category?.name ?? dictionary.skills.eyebrow), names)}`
              }),
            )
          : dictionary.skills.emptyState,
      ),
    about: () =>
      section(
        { description: about?.description, title: about?.title || dictionary.about.fallbackTitle },
        richTextToMarkdown(about?.body),
        ...(about?.pointGroups ?? []).flatMap((group) => [
          `### ${inlineText(group.title)}`,
          richTextToMarkdown(group.content, ENTRY_TEXT_LEVEL),
        ]),
      ),
    // Like the page: an empty journal has no section.
    journal: () =>
      journal.length > 0
        ? section(
            resolveSectionCopy(sectionsContent?.journal, dictionary.journal),
            joinLines(
              journal.map((entry) =>
                linkItem(entry.title, `${home}/journal/${entry.slug}`, entry.shortDescription),
              ),
            ),
          )
        : null,
    testimonials: () =>
      section(
        resolveSectionCopy(sectionsContent?.testimonials, dictionary.testimonials),
        ...(testimonials.length > 0
          ? testimonials.map((testimonial) => {
              const company =
                typeof testimonial.company === 'object' ? testimonial.company?.name : null
              const quote = testimonial.quote.trim().split(/\n+/).map(inlineText)

              return [
                ...quote,
                `— ${inlineList([testimonial.author, testimonial.role, company], ', ')}`,
              ]
                .map((line) => `> ${line}`)
                .join('\n>\n')
            })
          : [dictionary.testimonials.emptyState]),
      ),
    contact: () =>
      section(
        {
          description: contact?.description,
          title: contact?.title || dictionary.contact.fallbackTitle,
        },
        joinLines([
          settings?.contactEmail &&
            `- ${markdownLink(inlineText(settings.contactEmail), `mailto:${settings.contactEmail}`)}`,
          location && `- ${labelled(locale, dictionary.contact.locationLabel, location)}`,
          ...(settings?.socialLinks ?? []).map(({ platform, url }) =>
            linkItem(socialLinkLabel(platform, url), url),
          ),
          resumeCta?.label && resumeUrl && linkItem(resumeCta.label, resumeUrl),
        ]),
      ),
  }

  // On the site the name is often the hero's title too: once is enough here.
  const heroTitle = inlineText(hero?.title)
  const availability =
    isShown('hero') || isShown('contact') ? inlineText(resolveAvailability(hero)) : null

  return `${joinBlocks([
    `# ${name}`,
    inlineText(settings?.profession),
    availability,
    ...(isShown('hero')
      ? [
          inlineText(hero?.eyebrow),
          heroTitle !== name && heroTitle,
          richTextToMarkdown(hero?.description),
          joinLines(
            (hero?.highlights ?? []).flatMap(({ value }) => {
              const text = inlineText(value)

              return text ? [`- ${text}`] : []
            }),
          ),
        ]
      : []),
    ...resolveHomeOrder(sections?.homeOrder).map((key) => isShown(key) && render[key]()),
    '---',
    joinLines([
      ...locales
        .filter((other) => other !== locale)
        .map((other) => linkItem(dictionary.markdown.otherLocaleLabel, `${siteUrl}/${other}`)),
      linkItem(dictionary.markdown.sitemapLabel, `${siteUrl}/sitemap.xml`),
      linkItem(dictionary.markdown.llmsLabel, `${siteUrl}/llms.txt`),
    ]),
  ])}\n`
}
