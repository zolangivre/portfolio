import { init } from '@sentry/nextjs'

import { dropConsoleBreadcrumb, scrubEvent, sentryOptions } from '@/lib/sentry'

init({
  ...sentryOptions,
  beforeBreadcrumb: dropConsoleBreadcrumb,
  beforeSend: scrubEvent,
  // By default, session tracking asks Sentry for the visitor's IP as well:
  // left out on top of `userInfo: false` (src/lib/sentry.ts).
  integrations: (defaults) => defaults.filter(({ name }) => name !== 'BrowserSession'),
})
