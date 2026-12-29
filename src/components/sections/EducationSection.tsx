import { Container } from '@/components/ui/Container'
import { Pill } from '@/components/ui/Pill'
import { SafeImage } from '@/components/ui/SafeImage'
import { formatMonthRange } from '@/lib/dates'
import type { Dictionary } from '@/lib/i18n/dictionary'
import type { Locale } from '@/lib/locale'
import { getImageSrc } from '@/lib/media'
import { timelineFoldHint } from '@/lib/timelineFold'
import type { SectionCopy } from '@/lib/sectionCopy'
import type { Education } from '@/payload-types'

import { Reveal } from '../ui/Reveal'
import { RichText } from '../ui/RichText'
import { SectionHeader } from '../ui/SectionHeader'
import { TimelineDetails } from '../ui/TimelineDetails'
import { TimelineRail } from '../ui/TimelineRail'

type EducationSectionProps = {
  content: SectionCopy
  dictionary: Dictionary
  education: Education[]
  locale: Locale
}

export function EducationSection({
  content,
  dictionary,
  education,
  locale,
}: EducationSectionProps) {
  return (
    <section aria-labelledby="education-title" className="content-section" id="education">
      <Container>
        <SectionHeader
          description={content.description}
          eyebrow={content.eyebrow}
          id="education-title"
          title={content.title}
        />

        {education.length > 0 ? (
          <div className="timeline">
            <TimelineRail />
            {education.map((entry, index) => {
              const school = typeof entry.school === 'object' && entry.school ? entry.school : null
              const schoolLogoUrl = getImageSrc(school?.logo)

              return (
                <Reveal className="timeline-row" delay={Math.min(index, 5) * 0.08} key={entry.id}>
                  <article className="timeline-item">
                    <div className="timeline-meta">
                      <Pill tone="accent">
                        {formatMonthRange(
                          entry.startDate,
                          entry.endDate,
                          locale,
                          dictionary.experience.present,
                        )}
                      </Pill>
                    </div>
                    <h3>{entry.degree}</h3>
                    {/* No wrap: a long name breaks beside the logo rather than
                        dropping below it and leaving the logo alone on a line. */}
                    <div className="timeline-company flex items-start gap-2">
                      {schoolLogoUrl ? (
                        <SafeImage
                          alt=""
                          className="mt-0.5 h-5 w-5 shrink-0 object-contain"
                          height={20}
                          src={schoolLogoUrl}
                          width={20}
                        />
                      ) : null}
                      {school?.website ? (
                        <a
                          className="min-w-0 transition hover:text-accent active:opacity-60"
                          href={school.website}
                          rel="noreferrer"
                          target="_blank"
                        >
                          {school.name}
                        </a>
                      ) : (
                        <span className="min-w-0">
                          {school?.name ?? dictionary.education.fallbackSchool}
                        </span>
                      )}
                    </div>
                    {/* Shown on the page rather than in a `title` tooltip, which
                        keyboard and touch visitors never get to see. */}
                    {school?.description ? (
                      <p className="timeline-company mt-1 text-xs">{school.description}</p>
                    ) : null}
                    {entry.location ? (
                      <p className="timeline-company mt-1 text-xs">{entry.location}</p>
                    ) : null}
                    <div className="timeline-body text-fg-muted">
                      {entry.fieldOfStudy ? (
                        <h4 className="text-base">{entry.fieldOfStudy}</h4>
                      ) : null}
                      {entry.description ? (
                        // Folded to its opening paragraph when it runs long.
                        <TimelineDetails
                          foldHint={timelineFoldHint(entry.description)}
                          hideLabel={dictionary.experience.hideDetailsLabel}
                          showLabel={dictionary.experience.showDetailsLabel}
                        >
                          <RichText content={entry.description} />
                        </TimelineDetails>
                      ) : null}
                    </div>
                  </article>
                </Reveal>
              )
            })}
          </div>
        ) : (
          <p className="empty-state">{dictionary.education.emptyState}</p>
        )}
      </Container>
    </section>
  )
}
