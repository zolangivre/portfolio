import type { CSSProperties } from 'react'

import { AvailabilityBadge, resolveAvailability } from '@/components/ui/AvailabilityBadge'
import { buttonClassName } from '@/components/ui/Button'
import { Container } from '@/components/ui/Container'
import { RichText } from '@/components/ui/RichText'
import { SafeImage } from '@/components/ui/SafeImage'
import { getImageSrc, getMediaUrl, placeholderProps } from '@/lib/media'
import type { Hero, Setting } from '@/payload-types'

type HeroSectionProps = {
  /** Shown only while neither the hero title nor the site name is set. */
  fallbackTitle: string
  hero: Hero | null
  settings: Setting | null
}

/** Place in the hero's entrance cascade, read by `.hero-rise` (styles.css). */
const riseStep = (step: number) => ({ '--hero-step': step }) as CSSProperties

const graphemes = new Intl.Segmenter(undefined, { granularity: 'grapheme' })

/**
 * The name as characters a reader would count: an accent or an emoji made of
 * several code points is typed in one go.
 */
const splitLetters = (text: string) => Array.from(graphemes.segment(text), ({ segment }) => segment)

/**
 * The title line wraps on phones, and should never break inside a
 * hyphenated word ("FULL- / STACK") or leave a dash opening a line: hyphens
 * between letters become non-breaking, and a dash stays with the word
 * before it.
 */
function keepTogether(text: string) {
  return text.replace(/(\p{L})-(?=\p{L})/gu, '$1\u2011').replace(/ ([—–])/g, '\u00a0$1')
}

/**
 * The entrance is CSS only (`.hero-rise`, `.hero-photo` and
 * `.hero-title-letter` in styles.css), so it starts with the first paint: run
 * from JavaScript, it left the whole hero invisible until hydration, seconds
 * on a phone.
 */
export function HeroSection({ fallbackTitle, hero, settings }: HeroSectionProps) {
  const title = hero?.title || settings?.name || fallbackTitle
  const availability = resolveAvailability(hero)
  const highlights = (hero?.highlights ?? []).filter((item) => item.value.trim().length > 0)
  const primaryCta = hero?.primaryCta
  const secondaryCta = hero?.secondaryCta
  const resumeCta = hero?.resumeCta
  const resumeUrl = getMediaUrl(resumeCta?.file)
  const photo = settings?.photo
  const photoUrl = getImageSrc(photo)
  const photoWidth = (typeof photo === 'object' && photo?.width) || 800
  const photoHeight = (typeof photo === 'object' && photo?.height) || 1000

  return (
    <section className="hero-section" aria-labelledby="hero-title">
      <Container
        // Below lg it reads name → photo → buttons → the rest: the text
        // column is dissolved (`contents`) so the photo can slot in under
        // the name, ordered with `order`; kept small so the name, the photo
        // and the buttons fit on the first screen. The buttons come before
        // the paragraphs there: under three paragraphs they sat two screens
        // down a phone. The identity — title,
        // name, photo — is centred like a contact card, with the buttons;
        // the paragraphs stay left-aligned, as long text reads best. From
        // lg they sit side by side, text on the left.
        className="flex flex-col lg:flex-row lg:items-center lg:justify-between lg:gap-12"
      >
        <div className="hero-copy contents lg:block">
          {availability ? (
            <div className="hero-rise mb-5 self-center lg:self-auto" style={riseStep(0)}>
              <AvailabilityBadge label={availability} />
            </div>
          ) : null}
          {hero?.eyebrow ? (
            <p className="hero-rise eyebrow hero-eyebrow" style={riseStep(1)}>
              {keepTogether(hero.eyebrow)}
            </p>
          ) : null}
          <h1 aria-label={title} className="self-center lg:self-auto" id="hero-title">
            {/* Every letter is there from the start and holds its place, so
                the box doesn't shift as they're typed in. Keyed by the title:
                edited in the live preview, it's typed again. */}
            <span aria-hidden="true" className="hero-title-letters" key={title}>
              {splitLetters(title).map((letter, index) => (
                <span
                  className="hero-title-letter"
                  key={index}
                  style={{ '--hero-letter': index } as CSSProperties}
                >
                  {letter}
                </span>
              ))}
            </span>
          </h1>
          {hero?.description ? (
            <div className="hero-rise order-3 lg:order-none" style={riseStep(2)}>
              <RichText content={hero.description} />
            </div>
          ) : null}
          <div
            className="hero-rise order-2 mb-8 flex flex-wrap justify-center gap-3 lg:order-none lg:mt-8 lg:mb-0 lg:justify-start"
            style={riseStep(3)}
          >
            {primaryCta?.label && primaryCta?.href ? (
              <a className={buttonClassName()} href={primaryCta.href}>
                {primaryCta.label}
              </a>
            ) : null}
            {secondaryCta?.label && secondaryCta?.href ? (
              <a className={buttonClassName('secondary')} href={secondaryCta.href}>
                {secondaryCta.label}
              </a>
            ) : null}
            {resumeCta?.label && resumeUrl ? (
              <a className={buttonClassName('secondary')} download href={resumeUrl}>
                {resumeCta.label}
              </a>
            ) : null}
          </div>
          {highlights.length > 0 ? (
            <div
              className="hero-rise hero-highlights dot-list order-3 mt-8 justify-center gap-y-2 text-sm text-fg-muted lg:order-none lg:justify-start"
              style={riseStep(4)}
            >
              {highlights.map((item, index) => (
                <span key={`${item.value}-${index}`}>{item.value}</span>
              ))}
            </div>
          ) : null}
        </div>
        {photoUrl ? (
          <div className="hero-photo relative order-1 mb-7 self-center lg:order-none lg:mb-0 lg:self-auto">
            <div
              aria-hidden="true"
              className="hero-photo-glow absolute inset-x-0 -inset-y-6 -z-10 rounded-[36px] bg-accent-soft blur-3xl lg:-inset-6"
            />
            <SafeImage
              {...placeholderProps(photo)}
              alt=""
              className="h-auto w-52 rounded-card border border-border shadow-raised sm:w-60 lg:w-80 lg:shrink-0"
              fetchPriority="high"
              height={photoHeight}
              loading="eager"
              sizes="(min-width: 1024px) 320px, (min-width: 640px) 240px, 208px"
              src={photoUrl}
              width={photoWidth}
            />
          </div>
        ) : null}
      </Container>
    </section>
  )
}
