/**
 * Lighthouse CI: `pnpm lighthouse`, run by hand (not in CI): before a release,
 * or after a change that adds JavaScript.
 *
 * Measures the production build the e2e suite serves (tests/e2e/serve.ts),
 * with its seeded database: a hero photo, a project mockup and gallery, a
 * journal cover, all generated (tests/e2e/prepare.ts). The numbers are for
 * comparing one version with the next; what visitors get is in Speed Insights.
 *
 * The network and the CPU are really slowed down (`throttlingMethod:
 * 'devtools'`), not simulated, Lighthouse's default. The simulation can't see
 * the regression the LCP budget is for: with the hero photo rendered by the
 * browser only, it said 5.2 s against 4.9 s, where the real throttling says
 * 5.2 s against 2.0 s (2026-12-22).
 *
 * Every budget only warns.
 * Budgets are a little above what the site measured: script on 2026-10-30
 * (home 325 KB, the heaviest page 356 KB), LCP (2.0 s at worst, plus 20%) and
 * total weight (752 KB at worst, plus 10%) on 2026-12-22. Raising one is a
 * decision: look at what grew first (`pnpm analyze`).
 */
const budget = (options) => ['warn', { aggregationMethod: 'median-run', ...options }]

module.exports = {
  ci: {
    collect: {
      startServerCommand: 'pnpm test:e2e:serve',
      startServerReadyPattern: 'Ready in',
      startServerReadyTimeout: 10 * 60 * 1000,
      url: [
        'http://localhost:3100/fr',
        'http://localhost:3100/fr/projects/e2e-alpha',
        'http://localhost:3100/fr/journal/e2e-first-memory',
      ],
      // Keeps the median run: a single one swings too much on a shared runner.
      numberOfRuns: 3,
      settings: { chromeFlags: '--no-sandbox', throttlingMethod: 'devtools' },
    },
    assert: {
      assertions: {
        'categories:performance': budget({ minScore: 0.9 }),
        'categories:accessibility': budget({ minScore: 1 }),
        'largest-contentful-paint': budget({ maxNumericValue: 2_400 }),
        'cumulative-layout-shift': budget({ maxNumericValue: 0.05 }),
        'total-blocking-time': budget({ maxNumericValue: 200 }),
        'resource-summary:script:size': budget({ maxNumericValue: 380_000 }),
        'total-byte-weight': budget({ maxNumericValue: 830_000 }),
      },
    },
    upload: {
      // Not `temporary-public-storage`: reports stay in the run's artifacts.
      target: 'filesystem',
      outputDir: 'lighthouse-report',
    },
  },
}
