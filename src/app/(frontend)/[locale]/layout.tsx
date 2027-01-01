import type { Metadata, Viewport } from 'next'
import { notFound } from 'next/navigation'
import { Baloo_2, Bagel_Fat_One, Inter } from 'next/font/google'
import React from 'react'
import { Analytics } from '@vercel/analytics/next'
import { SpeedInsights } from '@vercel/speed-insights/next'

import { BrowserChromeColor } from '@/components/layout/BrowserChromeColor'
import { Footer } from '@/components/layout/Footer'
import { Header } from '@/components/layout/Header'
import { IndexRail } from '@/components/layout/IndexRail'
import { LivePreviewRefresh } from '@/components/preview/LivePreviewRefresh'
import { PreviewBanner } from '@/components/preview/PreviewBanner'
import { JsonLd } from '@/components/seo/JsonLd'
import { MotionProvider } from '@/components/providers/MotionProvider'
import { RouteCopyProvider } from '@/components/providers/RouteCopyProvider'
import { ThemeProvider } from '@/components/providers/ThemeProvider'
import { AmbientBackground } from '@/components/ui/AmbientBackground'
import { CardTilt } from '@/components/ui/CardTilt'
import { CursorEffects } from '@/components/ui/CursorEffects'
import { getDictionary } from '@/lib/i18n/dictionary'
import { defaultLocale, locales, type Locale } from '@/lib/locale'
import { getMediaUrl } from '@/lib/media'
import { navItems, railItems } from '@/lib/nav'
import { isPreview } from '@/lib/preview'
import {
  getFooter,
  getGlobalSettings,
  getJournalEntries,
  getNavigation,
  getSectionsVisibility,
} from '@/lib/queries'
import { homeTitle, OG_LOCALES, personJsonLd, websiteJsonLd } from '@/lib/seo'
import { BROWSER_CHROME_COLORS } from '@/lib/theme/browserChrome'
import { buildThemeStyle } from '@/lib/theme/palette'

import '../../globals.css'
import './font-fallbacks.css'
import './styles.css'

// Payload's afterChange hooks revalidate by tag the moment content is saved,
// so this interval is only a safety net for edits that bypass them (scripts,
// `payload migrate`). It must stay a literal — Next requires the value to be
// statically analyzable — and mirrors FALLBACK_REVALIDATE in `@/lib/cache`.
export const revalidate = 86400

const siteUrl = process.env.NEXT_PUBLIC_SITE_URL ?? 'http://localhost:3000'

// The faces shown until these arrive are in font-fallbacks.css, one per weight
// and letter case, closer than the single one next/font would generate.
const baloo2 = Baloo_2({
  adjustFontFallback: false,
  display: 'swap',
  fallback: ['Baloo Metrics'],
  subsets: ['latin'],
  variable: '--font-baloo-2',
})

const inter = Inter({
  adjustFontFallback: false,
  display: 'swap',
  fallback: ['Inter Metrics'],
  subsets: ['latin'],
  variable: '--font-inter',
})

const bagelFatOne = Bagel_Fat_One({
  adjustFontFallback: false,
  display: 'swap',
  fallback: ['Bagel Metrics'],
  subsets: ['latin'],
  variable: '--font-bagel-fat-one',
  weight: '400',
})

type LayoutParams = { locale: string }

// Tints the mobile browser chrome to the page. These two follow the system
// scheme; BrowserChromeColor takes over once the theme toggle disagrees.
// `cover` runs the background under the notch, and is what makes the
// env(safe-area-inset-*) paddings in styles.css anything but 0.
export const viewport: Viewport = {
  themeColor: [
    { color: BROWSER_CHROME_COLORS.light, media: '(prefers-color-scheme: light)' },
    { color: BROWSER_CHROME_COLORS.dark, media: '(prefers-color-scheme: dark)' },
  ],
  viewportFit: 'cover',
}

export function generateStaticParams() {
  return locales.map((locale) => ({ locale }))
}

function resolveLocale(locale: string): Locale {
  return locales.includes(locale as Locale) ? (locale as Locale) : defaultLocale
}

export async function generateMetadata({
  params,
}: {
  params: Promise<LayoutParams>
}): Promise<Metadata> {
  const { locale: rawLocale } = await params
  const locale = resolveLocale(rawLocale)
  const settings = await getGlobalSettings(locale)
  const dictionary = getDictionary(locale)
  const title = settings?.seo?.defaultTitle ?? dictionary.meta.defaultTitle
  const home = homeTitle({
    fallback: title,
    name: settings?.name,
    profession: settings?.profession,
  })
  const description = settings?.seo?.defaultDescription ?? dictionary.meta.defaultDescription

  return {
    metadataBase: new URL(siteUrl),
    description,
    // No `images`: `opengraph-image.tsx` supplies the card.
    openGraph: {
      description,
      locale: OG_LOCALES[locale],
      siteName: settings?.name ?? title,
      title: home,
      type: 'website',
      url: `/${locale}`,
    },
    // No `images`: X falls back to og:image, the generated card, so the
    // homepage shares the same picture on X as everywhere else.
    twitter: {
      card: 'summary_large_image',
      description,
      title: home,
    },
    // Only the homepage keeps these: every other page sets its own through
    // `pageMetadata` (@/lib/seo), or it would inherit this canonical.
    alternates: {
      canonical: `/${locale}`,
      languages: {
        ...Object.fromEntries(locales.map((entry) => [entry, `/${entry}`])),
        'x-default': '/fr',
      },
    },
    title: {
      default: home,
      template: `%s | ${title}`,
    },
  }
}

export default async function LocaleLayout(props: {
  children: React.ReactNode
  params: Promise<LayoutParams>
}) {
  const { children, params } = props
  const { locale: rawLocale } = await params

  if (!locales.includes(rawLocale as Locale)) {
    notFound()
  }

  const locale = rawLocale as Locale
  const dictionary = getDictionary(locale)

  const [navigation, footer, settings, sections, journal, preview] = await Promise.all([
    getNavigation(locale),
    getFooter(locale),
    getGlobalSettings(locale),
    getSectionsVisibility(locale),
    getJournalEntries(locale),
    isPreview(),
  ])
  const items = navItems({
    hasJournalEntries: journal.length > 0,
    items: navigation?.items,
    journalLabel: dictionary.nav.journalLabel,
    locale,
    sections,
  })

  const themeStyle = buildThemeStyle(settings?.theme?.primaryColor, settings?.theme?.accentColor)
  const photoUrl = getMediaUrl(settings?.photo)
  const backgroundPhotos = (settings?.theme?.backgroundPhotos ?? []).flatMap((row) => {
    const url = getMediaUrl(row.photo)

    return url ? [url] : []
  })
  const jsonLd = [
    personJsonLd({
      // No fallback: the dictionary's describes the site, not the person.
      description: settings?.seo?.defaultDescription,
      email: settings?.contactEmail,
      jobTitle: settings?.profession,
      locale,
      name: settings?.name,
      photoUrl,
      sameAs: (settings?.socialLinks ?? []).map((link) => link.url),
      siteUrl,
    }),
    websiteJsonLd({
      alternateName: settings?.seo?.defaultTitle,
      name: settings?.name,
      siteUrl,
    }),
  ]

  return (
    <html
      className={`${baloo2.variable} ${inter.variable} ${bagelFatOne.variable}`}
      data-scroll-behavior="smooth"
      lang={locale}
      suppressHydrationWarning
    >
      <body>
        <style dangerouslySetInnerHTML={{ __html: themeStyle }} />
        {jsonLd.map((data) => (
          <JsonLd data={data} key={String(data['@type'])} />
        ))}
        <a className="skip-link" href="#main-content">
          {dictionary.nav.skipToContent}
        </a>
        <ThemeProvider
          attribute="class"
          defaultTheme={settings?.theme?.defaultTheme ?? 'system'}
          disableTransitionOnChange
          enableSystem
        >
          <BrowserChromeColor />
          <MotionProvider>
            <AmbientBackground
              photos={backgroundPhotos}
              variant={settings?.theme?.backgroundStyle}
            />
            <CursorEffects effect={settings?.theme?.cursorEffect} />
            <CardTilt />
            <IndexRail dictionary={dictionary} items={railItems(items, sections)} locale={locale} />
            <div className="site-shell">
              <Header dictionary={dictionary} items={items} locale={locale} settings={settings} />
              <main id="main-content">
                <RouteCopyProvider
                  notFound={dictionary.notFound}
                  routeError={dictionary.routeError}
                >
                  {children}
                </RouteCopyProvider>
              </main>
              <Footer dictionary={dictionary} footer={footer} locale={locale} settings={settings} />
            </div>
          </MotionProvider>
        </ThemeProvider>
        {preview ? (
          <>
            <LivePreviewRefresh />
            <PreviewBanner exitLabel={dictionary.preview.exit} label={dictionary.preview.banner} />
          </>
        ) : null}
        <Analytics />
        <SpeedInsights />
      </body>
    </html>
  )
}
