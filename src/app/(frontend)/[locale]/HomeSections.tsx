import type { ReactNode } from 'react'

import { AboutSection } from '@/components/sections/AboutSection'
import { ContactSection } from '@/components/sections/ContactSection'
import { EducationSection } from '@/components/sections/EducationSection'
import { ExperienceSection } from '@/components/sections/ExperienceSection'
import { HeroSection } from '@/components/sections/HeroSection'
import { JournalPreviewSection } from '@/components/sections/JournalPreviewSection'
import { ProjectsSection } from '@/components/sections/ProjectsSection'
import { SkillsSection } from '@/components/sections/SkillsSection'
import { TestimonialsSection } from '@/components/sections/TestimonialsSection'
import { Reveal } from '@/components/ui/Reveal'
import { resolveHomeOrder, type HomeSectionKey } from '@/lib/homeOrder'
import type { Dictionary } from '@/lib/i18n/dictionary'
import type { Locale } from '@/lib/locale'
import { resolveSectionCopy } from '@/lib/sectionCopy'
import type {
  About,
  Contact,
  Education,
  Experience,
  Hero,
  Journal,
  Project,
  SectionsContent,
  SectionsVisibility,
  Setting,
  Skill,
  Testimonial,
} from '@/payload-types'

export type HomeData = {
  about: About | null
  contact: Contact | null
  education: Education[]
  experiences: Experience[]
  hero: Hero | null
  journal: Journal[]
  projects: Project[]
  sections: SectionsVisibility | null
  sectionsContent: SectionsContent | null
  settings: Setting | null
  skills: Skill[]
  testimonials: Testimonial[]
}

type HomeSectionsProps = {
  data: HomeData
  dictionary: Dictionary
  locale: Locale
}

/**
 * The homepage's sections: the hero, then the others in the order chosen in
 * the admin. Shared by the page and the dev-only worst-case route
 * (dev/break-ui), so both render exactly the same markup from whatever data
 * they're handed.
 */
export function HomeSections({ data, dictionary, locale }: HomeSectionsProps) {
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

  // `null` for a section that doesn't show.
  const rendered: Record<HomeSectionKey, ReactNode> = {
    projects:
      sections?.projects !== false ? (
        <ProjectsSection
          content={resolveSectionCopy(sectionsContent?.projects, dictionary.projects)}
          dictionary={dictionary}
          layout={sectionsContent?.projects?.layout}
          locale={locale}
          projects={projects}
        />
      ) : null,
    experience:
      sections?.experience !== false ? (
        <ExperienceSection
          content={resolveSectionCopy(sectionsContent?.experience, dictionary.experience)}
          dictionary={dictionary}
          experiences={experiences}
          locale={locale}
        />
      ) : null,
    education:
      sections?.education !== false ? (
        <EducationSection
          content={resolveSectionCopy(sectionsContent?.education, dictionary.education)}
          dictionary={dictionary}
          education={education}
          locale={locale}
        />
      ) : null,
    skills:
      sections?.skills !== false ? (
        <SkillsSection
          content={resolveSectionCopy(sectionsContent?.skills, dictionary.skills)}
          dictionary={dictionary}
          layout={sectionsContent?.skills?.layout}
          locale={locale}
          // Hidden, the projects have no page to link to.
          projects={sections?.projects !== false ? projects : []}
          skills={skills}
        />
      ) : null,
    about:
      sections?.about !== false ? <AboutSection about={about} dictionary={dictionary} /> : null,
    // An empty preview would lead nowhere, so no empty state.
    journal:
      sections?.journal !== false && journal.length > 0 ? (
        <JournalPreviewSection
          content={resolveSectionCopy(sectionsContent?.journal, dictionary.journal)}
          dictionary={dictionary}
          entries={journal}
          locale={locale}
        />
      ) : null,
    testimonials:
      sections?.testimonials !== false ? (
        <TestimonialsSection
          content={resolveSectionCopy(sectionsContent?.testimonials, dictionary.testimonials)}
          dictionary={dictionary}
          testimonials={testimonials}
        />
      ) : null,
    contact:
      sections?.contact !== false ? (
        <ContactSection contact={contact} dictionary={dictionary} hero={hero} settings={settings} />
      ) : null,
  }

  return (
    <>
      {sections?.hero !== false ? (
        // No <Reveal>: it would hide the hero until hydration. Its entrance is
        // in CSS, see HeroSection.
        <HeroSection
          fallbackTitle={dictionary.hero.fallbackTitle}
          hero={hero}
          settings={settings}
        />
      ) : (
        // The hero carries the page's h1; without it, every section opens on
        // an h2, so the page still gets one, for screen readers only.
        <h1 className="sr-only">{settings?.name || dictionary.meta.fallbackName}</h1>
      )}
      {resolveHomeOrder(sections?.homeOrder).map((key) =>
        rendered[key] ? <Reveal key={key}>{rendered[key]}</Reveal> : null,
      )}
    </>
  )
}
