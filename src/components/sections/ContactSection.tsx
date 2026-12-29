import { AvailabilityBadge, resolveAvailability } from '@/components/ui/AvailabilityBadge'
import { buttonClassName } from '@/components/ui/Button'
import { cardClassName } from '@/components/ui/Card'
import { CopyButton } from '@/components/ui/CopyButton'
import { Container } from '@/components/ui/Container'
import { SafeImage } from '@/components/ui/SafeImage'
import { getImageSrc, getMediaUrl } from '@/lib/media'
import type { Dictionary } from '@/lib/i18n/dictionary'
import type { Contact, Hero, Setting } from '@/payload-types'

import { ContactForm } from './ContactForm'
import { BuiltInSocialIcon, socialLinkLabel } from '../ui/SocialIcons'
import { Reveal } from '../ui/Reveal'
import { SectionHeader } from '../ui/SectionHeader'

type ContactSectionProps = {
  contact: Contact | null
  dictionary: Dictionary
  /** The only source of the availability and the CV, shown here as well. */
  hero: Hero | null
  settings: Setting | null
}

function PinIcon() {
  return (
    <svg
      aria-hidden="true"
      // Centred on the first line of a city that wraps.
      className="mt-0.5 shrink-0"
      fill="none"
      height="16"
      viewBox="0 0 24 24"
      width="16"
    >
      <path
        d="M12 21.5s7-6.1 7-11.5a7 7 0 1 0-14 0c0 5.4 7 11.5 7 11.5Z"
        stroke="currentColor"
        strokeLinejoin="round"
        strokeWidth="2"
      />
      <circle cx="12" cy="10" r="2.5" stroke="currentColor" strokeWidth="2" />
    </svg>
  )
}

export function ContactSection({ contact, dictionary, hero, settings }: ContactSectionProps) {
  const title = contact?.title || dictionary.contact.fallbackTitle
  const email = settings?.contactEmail
  const socialLinks = settings?.socialLinks ?? []
  const successMessage = contact?.successMessage || dictionary.contact.fallbackSuccessMessage
  const availability = resolveAvailability(hero)
  const location = contact?.location?.trim()
  const resumeCta = hero?.resumeCta
  const resumeUrl = getMediaUrl(resumeCta?.file)
  const resume = resumeCta?.label && resumeUrl ? { label: resumeCta.label, url: resumeUrl } : null
  const hasDetails = Boolean(availability || location || resume)
  // With none of these, the card would be its eyebrow alone.
  const hasReachOut = Boolean(email) || socialLinks.length > 0 || hasDetails

  return (
    <section aria-labelledby="contact-title" className="content-section" id="contact">
      <Container>
        <SectionHeader
          description={contact?.description ?? undefined}
          eyebrow={contact?.eyebrow || dictionary.contact.eyebrow}
          id="contact-title"
          title={title}
        />

        {/* minmax(0, …): a track never widens to fit a long unbroken email.
            Without the card, the form keeps the width of its column, on the
            left: the same tracks, swapped. */}
        <div
          className={`grid grid-cols-[minmax(0,1fr)] gap-6 ${
            hasReachOut
              ? 'lg:grid-cols-[minmax(0,0.9fr)_minmax(0,1.1fr)]'
              : 'lg:grid-cols-[minmax(0,1.1fr)_minmax(0,0.9fr)]'
          }`}
        >
          {hasReachOut ? (
            <Reveal
              className={cardClassName({ className: 'flex flex-col p-8', interactive: false })}
            >
              <p className="eyebrow mb-0">{dictionary.contact.reachOut}</p>
              {email ? (
                // The address wraps within its own box (anywhere, since it has
                // no spaces) so the copy button stays beside it.
                <div className="mt-4 flex items-center gap-x-1">
                  <a
                    className="min-w-0 text-xl font-semibold text-fg wrap-anywhere transition hover:text-accent active:opacity-60"
                    href={`mailto:${email}`}
                  >
                    {email}
                  </a>
                  <CopyButton
                    ariaLabel={dictionary.contact.copyEmailAriaLabel}
                    copiedLabel={dictionary.contact.copiedLabel}
                    failedLabel={dictionary.contact.copyFailedLabel}
                    value={email}
                  />
                </div>
              ) : null}
              {socialLinks.length > 0 ? (
                <div className="mt-6 flex flex-wrap gap-4 text-sm text-fg-muted">
                  {socialLinks.map((link) => {
                    const iconUrl = getImageSrc(link.icon)

                    return (
                      <a
                        className="group inline-flex items-center gap-2 transition hover:text-accent active:opacity-60 pointer-coarse:min-h-11"
                        href={link.url}
                        key={link.id ?? link.url}
                        rel="noreferrer"
                        target="_blank"
                      >
                        <span className="inline-flex transition group-hover:-translate-y-0.5 group-hover:scale-110">
                          {iconUrl ? (
                            <SafeImage
                              alt=""
                              className="h-4 w-4 object-contain"
                              fallback={<BuiltInSocialIcon platform={link.platform} />}
                              height={16}
                              src={iconUrl}
                              width={16}
                            />
                          ) : (
                            <BuiltInSocialIcon platform={link.platform} />
                          )}
                        </span>
                        {socialLinkLabel(link.platform, link.url)}
                      </a>
                    )
                  })}
                </div>
              ) : null}
              {hasDetails ? (
                // At the bottom of the card, which the grid stretches to the
                // height of the form.
                <div className="mt-auto flex flex-col items-start gap-4 pt-8">
                  {availability ? <AvailabilityBadge label={availability} /> : null}
                  {location ? (
                    <p className="flex items-start gap-2 text-sm text-fg-muted">
                      <PinIcon />
                      <span className="sr-only">{dictionary.contact.locationLabel}</span>
                      <span className="min-w-0 wrap-anywhere">{location}</span>
                    </p>
                  ) : null}
                  {resume ? (
                    <a className={buttonClassName('secondary')} download href={resume.url}>
                      {resume.label}
                    </a>
                  ) : null}
                </div>
              ) : null}
            </Reveal>
          ) : null}

          <Reveal
            className={cardClassName({ className: 'p-8', interactive: false })}
            delay={hasReachOut ? 0.1 : 0}
          >
            <ContactForm dictionary={dictionary} successMessage={successMessage} />
          </Reveal>
        </div>
      </Container>
    </section>
  )
}
