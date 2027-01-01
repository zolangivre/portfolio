import { NextResponse, type NextRequest } from 'next/server'

import { defaultLocale, locales, type Locale } from '@/lib/locale'
import { prefersMarkdown } from '@/lib/markdown/accept'

/**
 * Paths only a vulnerability scanner asks for: PHP, ASP and CGI scripts,
 * dotfiles and folders (`/.env`, `/.git/config`), WordPress (`/wp-login.php`,
 * `/wp-admin/`) and config or dump files. None of them exists on this site,
 * and none can be a redirect's old URL. Sending them on to `/fr/...` costs a
 * second function call and a full render of the 404 page, and a scanner asks
 * for hundreds in a row.
 */
const SCANNER_PROBE =
  /(?:^|\/)(?:\.[^/]+|wp-[^/]*)(?:\/|$)|\.(?:php\d?|aspx?|jsp|cgi|env|ini|bak|sql|ya?ml)$/i

/**
 * The localized URLs with no Markdown version: the projects and journal pages,
 * and the share images. An unknown slug is one of them, since only the
 * database can tell it from a real one: its 404 stays HTML.
 */
const HTML_ONLY = new RegExp(
  `^/(?:${locales.join('|')})/(?:projects|journal)(?:/[^/]+)?$|/opengraph-image[^/]*$`,
)

function detectLocale(request: NextRequest): Locale {
  const acceptLanguage = request.headers.get('accept-language')

  if (!acceptLanguage) {
    return defaultLocale
  }

  const preferred = acceptLanguage
    .split(',')
    .map((part) => part.split(';')[0]?.trim().toLowerCase().slice(0, 2))

  const match = preferred.find((lang) => locales.includes(lang as Locale))

  return (match as Locale | undefined) ?? defaultLocale
}

export function proxy(request: NextRequest) {
  const { pathname } = request.nextUrl

  // The matcher only lets a localized path in when its request mentions
  // Markdown. The rest stays for the case where the matcher and the locale
  // list drift apart.
  const hasLocalePrefix = locales.some(
    (locale) => pathname === `/${locale}` || pathname.startsWith(`/${locale}/`),
  )

  if (hasLocalePrefix) {
    // An agent reads the homepage, or learns that a page doesn't exist, in
    // Markdown: app/markdown/[locale]/[[...rest]]/route.ts.
    if (prefersMarkdown(request.headers.get('accept')) && !HTML_ONLY.test(pathname)) {
      const url = request.nextUrl.clone()
      url.pathname = `/markdown${pathname}`

      return NextResponse.rewrite(url)
    }

    return NextResponse.next()
  }

  if (SCANNER_PROBE.test(pathname)) {
    return new NextResponse(null, { status: 404 })
  }

  const locale = detectLocale(request)
  const url = request.nextUrl.clone()
  url.pathname = `/${locale}${pathname === '/' ? '' : pathname}`

  return NextResponse.redirect(url)
}

// On Vercel the proxy is a function of its own, billed for every request it
// runs on, and it runs before the cache. So it only matches the paths it has
// something to do with: not the localized pages (`/fr`, `/en/...`), which it
// would only let through, and which the cache serves without it. The second
// entry is the exception: a localized page asked for in Markdown, which no
// browser does. The locales are written out because Next reads this value at
// build time: keep them in step with `locales` in @/lib/locale.
export const config = {
  matcher: [
    '/((?!fr(?:/|$)|en(?:/|$)|admin|api|_next|favicon.ico|robots.txt|sitemap.xml|llms.txt|.*\\.(?:svg|png|jpg|jpeg|gif|webp|ico|css|js|map)$).*)',
    {
      source: '/:locale(fr|en)/:path*',
      has: [{ type: 'header', key: 'accept', value: '.*text/markdown.*' }],
    },
  ],
}
