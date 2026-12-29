import { withPayload } from '@payloadcms/next/withPayload'
import { withSentryConfig } from '@sentry/nextjs/config'
import type { NextConfig } from 'next'
import path from 'path'
import { fileURLToPath } from 'url'

import { enforcedPolicy, reportOnlyPolicy, sentrySecurityEndpoint } from './src/lib/csp'

const __filename = fileURLToPath(import.meta.url)
const dirname = path.dirname(__filename)

// Headers are fixed at build time (routes manifest), so this reads the build's
// environment: the DSN and environment the client SDK gets (src/lib/sentry.ts).
const cspReportOnly = reportOnlyPolicy({
  dev: process.env.NODE_ENV === 'development',
  preview: process.env.VERCEL_ENV === 'preview',
  reportUri: sentrySecurityEndpoint(
    process.env.NEXT_PUBLIC_SENTRY_DSN,
    process.env.VERCEL_ENV || process.env.NEXT_PUBLIC_VERCEL_ENV,
  ),
})

const nextConfig: NextConfig = {
  // The e2e suite builds into its own directory (tests/e2e/serve.ts). The
  // data cache lives under distDir and its keys don't include the database,
  // so a shared `.next` let an e2e build and a regular build serve each
  // other's content.
  distDir: process.env.NEXT_DIST_DIR || '.next',
  images: {
    // No optimizer: every <Image> source is a Payload upload served straight
    // from the R2 custom domain, and the smaller copies the srcSet needs are
    // generated once, at upload (`imageSizes` in collections/Media.ts). The
    // loader only picks one of them per width (src/lib/mediaLoader.ts). With
    // a custom loader Next answers 404 on /_next/image, so Vercel transforms
    // nothing and no image round-trips through a function.
    loader: 'custom',
    loaderFile: './src/lib/mediaLoader.ts',
    // The srcSet candidates: the three copies, then the main file (capped at
    // 1920px). No imageSizes: below 480 there is no smaller file to point at,
    // so those steps would only repeat the 480px copy under a false width.
    // A small fixed-width image (a logo) then gets the 480px copy at 1x.
    deviceSizes: [480, 960, 1440, 1920],
    imageSizes: [],
  },
  // Withheld from every route, the admin included (withPayload honours it).
  poweredByHeader: false,
  // Baseline security headers. HSTS is left to Vercel, which sets it on custom
  // domains, and to Cloudflare in front of it; declaring it here too would
  // only duplicate the header.
  headers: async () => [
    {
      source: '/:path*',
      headers: [
        { key: 'X-Content-Type-Options', value: 'nosniff' },
        { key: 'Referrer-Policy', value: 'strict-origin-when-cross-origin' },
        { key: 'Permissions-Policy', value: 'camera=(), microphone=(), geolocation=()' },
      ],
    },
    // Framing. The admin and the API are never embedded: framing the panel is
    // a clickjacking route to authenticated actions. The site's pages and the
    // preview route are framed by one thing only, the admin's Live Preview,
    // on the same origin — so same-origin framing, for both the legacy header
    // and CSP, which also refuses plugins, a foreign <base> and forms posting
    // elsewhere (src/lib/csp.ts). Disjoint sources, so no header is sent twice.
    {
      source: '/((?!fr(?:/|$)|en(?:/|$)|api/preview$).*)',
      headers: [{ key: 'X-Frame-Options', value: 'DENY' }],
    },
    // The generated share cards stay out of image search, like the uploads
    // (media.zolangivre.com sends the same header). Social crawlers ignore it.
    {
      source: '/:path(.*opengraph-image.*)',
      headers: [{ key: 'X-Robots-Tag', value: 'noindex' }],
    },
    ...['/:locale(fr|en)', '/:locale(fr|en)/:path*', '/api/preview'].map((source) => ({
      source,
      headers: [
        { key: 'X-Frame-Options', value: 'SAMEORIGIN' },
        { key: 'Content-Security-Policy', value: enforcedPolicy },
      ],
    })),
    // The script policy of the pages (src/lib/csp.ts), in Report-Only for now:
    // violations go to Sentry and block nothing. Once a week of reports from
    // production is clean, it moves into the enforced header above. The admin
    // gets none.
    ...['/:locale(fr|en)', '/:locale(fr|en)/:path*'].map((source) => ({
      source,
      headers: [{ key: 'Content-Security-Policy-Report-Only', value: cspReportOnly }],
    })),
  ],
  webpack: (webpackConfig) => {
    webpackConfig.resolve.extensionAlias = {
      '.cjs': ['.cts', '.cjs'],
      '.js': ['.ts', '.tsx', '.js', '.jsx'],
      '.mjs': ['.mts', '.mjs'],
    }

    return webpackConfig
  },
  turbopack: {
    root: path.resolve(dirname),
  },
}

const COLOR_SCHEME_HINT = 'Sec-CH-Prefers-Color-Scheme'

/**
 * withPayload asks every route for the visitor's colour scheme (`Accept-CH`,
 * `Critical-CH`, `Vary`), which only the admin reads, to pick its theme on the
 * server. `Critical-CH` makes Chrome drop its first request and send it again
 * with the hint, so on the site it cost a first visit a round trip for
 * nothing: keep the three headers on the admin alone.
 */
function withAdminOnlyColorSchemeHint(config: NextConfig): NextConfig {
  return {
    ...config,
    headers: async () => {
      const rules = (await config.headers?.()) ?? []

      return rules.flatMap((rule) => {
        const hints = rule.headers.filter(({ value }) => value === COLOR_SCHEME_HINT)

        if (hints.length === 0) {
          return [rule]
        }

        const others = rule.headers.filter(({ value }) => value !== COLOR_SCHEME_HINT)

        return [
          ...(others.length > 0 ? [{ ...rule, headers: others }] : []),
          { ...rule, headers: hints, source: '/admin/:path*' },
        ]
      })
    },
  }
}

const payloadConfig = withAdminOnlyColorSchemeHint(
  withPayload(nextConfig, { devBundleServerPackages: false }),
)

export default withSentryConfig(payloadConfig, {
  org: 'zolan-givre-organisation',
  project: 'portfolio',
  // Uploads the source maps so errors show the real code. Without the token
  // the build still passes, and stack traces stay minified.
  authToken: process.env.SENTRY_AUTH_TOKEN,
  widenClientFileUpload: true,
  silent: !process.env.CI,
  telemetry: false,
})
