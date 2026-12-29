# CI

**English** · [Français](ci.fr.md)

[`.github/workflows/ci.yml`](../../.github/workflows/ci.yml), job by job, and
its two helper scripts. Back to [GitHub](README.md).

**Runs** on every push to `main` and `staging`, and on every pull request. A
new push to a pull request cancels its run in progress. A push to `staging`
or `main` is never cancelled: each commit gets a concurrency group of its
own, so the release-please merge (whose run skips every job) can't cancel or
replace the run testing the merge before it. Every job has a timeout, about
five times its usual length, and every action is pinned to a commit SHA
(Dependabot bumps them). The token is read-only
(`permissions: contents: read`), and no job uses a secret.

```mermaid
flowchart LR
  L[Lint & typecheck]
  U["Unit tests<br/>(coverage + dom)"]
  D["Docs fr/en in sync<br/>(PRs only)"]
  C[Changes] --> I[Integration tests]
  C --> E[E2E tests]
```

| Job                | Does                                                                                                  | Needs Postgres | Time    |
| ------------------ | ----------------------------------------------------------------------------------------------------- | -------------- | ------- |
| Lint & typecheck   | `pnpm lint`, `pnpm exec tsc --noEmit`, [`pnpm knip`](#knip)                                           | no             | ~1 min  |
| Unit tests         | `pnpm test:coverage` (fails under 90%), then `pnpm test:dom` (components in jsdom, about a second)    | no             | ~30 s   |
| Docs fr/en in sync | [`check-doc-pairs.sh`](#docs-fren-in-sync), on PRs only                                               | no             | seconds |
| Changes            | [`ci-site-changed.sh`](#changes-skipping-the-slow-tests): do the slow jobs need to run?               | no             | seconds |
| Integration tests  | `pnpm test:int`: the real Payload Local API, the [schema drift test](#the-schema-drift-test) included | yes, empty     | ~50 s   |
| E2E tests          | `pnpm test:e2e`: Chromium and `mobile-safari` (iPhone 15, WebKit) against the seeded production build | yes, seeded    | ~4 min  |

Every job runs on Ubuntu with Node 26 and `pnpm install --frozen-lockfile`.
All six are required checks of the [ruleset](README.md#ruleset) (their
names must match it).

## When a job is skipped

Every job except Docs is skipped when the code was already tested (the
`&run-ci` condition, defined once on the first job and reused):

- the `pull_request` run of the **`staging → main` PR**: the push run on
  `staging` already tests the same commit;
- **release-please's version PR** (branch `release-please--…`), and its merge
  into `staging` (`Merge pull request … release-please--` or
  `chore(staging): version X.Y.Z`): it only touches `package.json` and
  `CHANGELOG.md`.

Docs runs on PRs only, minus the same two.

A job skipped by its condition counts as passed for the ruleset, which
skipping the whole workflow with `paths:` wouldn't: nothing waits forever.

## Changes: skipping the slow tests

On a pull request, [`ci-site-changed.sh`](../../.github/ci-site-changed.sh)
decides whether integration and e2e need to run. It lists
what is **safe** to skip, not what is risky:

| Changed files                                                                                                  | Integration and e2e |
| -------------------------------------------------------------------------------------------------------------- | ------------------- |
| Only `docs/`, any `*.md`, `.claude/`, `.githooks/`, `.github/` (other than below)                              | skipped             |
| `.github/workflows/ci.yml` or `.github/ci-site-changed.sh` (a change must prove itself)                        | run                 |
| Anything else: `src/`, `tests/`, `package.json`, the lockfile, a config, a migration, a file nobody thought of | run                 |
| No changed file found                                                                                          | run                 |

It writes `site=true|false` to the job's output and the reason to the run's
Summary. **Fail closed**: those jobs are skipped only when Changes ran,
succeeded, and said `false`. If Changes failed, they run anyway. Pushes
to `staging` and `main` always run everything: that's what Vercel deploys.

Run it locally to see what a branch would get:

```sh
bash .github/ci-site-changed.sh origin/staging
```

## Docs fr/en in sync

[`check-doc-pairs.sh`](../../.github/check-doc-pairs.sh) fails a PR that
changes one language of a translated document and not the other. Pairs are
found, not listed: every tracked `<name>.fr.md` goes with `<name>.md`, so
`README.md` and every file under `docs/` are covered as soon as their twin
exists. Adding or deleting a pair counts as changing both. The Claude Code
guide (`docs/ai/`) is in French only, so it has no pairs to check.

For a change that really is one-sided (a French typo, a link only one
version has), add this line to one of the PR's commit messages:

```txt
Docs-Sync: skip
```

Locally: `bash .github/check-doc-pairs.sh origin/staging`.

## Integration tests

A `postgres:17-alpine` service (production's major version, on Neon) with the database of `.env.test`
(`payload-portfolio-test`), so the suite runs with no CI-specific config. The
database starts empty: the suite's global setup builds it with
`payload migrate:fresh`, from the migrations alone. That also proves a fresh
`payload migrate` (a new environment, a preview branch) still works. The
suite refuses to start unless `DATABASE_URL` is a local database named
`*-test`, and never reads `.env`.

### Postgres 17 locally

`docker-compose.yml` runs Postgres 17 too, on a new volume, `pgdata17`:
Postgres 17 can't open the files of the old `pgdata` volume (16). To keep a
local database, dump it from the old volume with a throwaway Postgres 16,
then load it into the new one (`docker volume ls` gives the volume's exact
name):

```sh
docker run --rm -d --name pg16 -p 5433:5432 -e POSTGRES_PASSWORD=postgres \
  -v payload-portfolio_pgdata:/var/lib/postgresql/data postgres:16-alpine
PGPASSWORD=postgres pg_dump -h localhost -p 5433 -U postgres payload-portfolio > local.sql
docker stop pg16
docker compose up -d postgres
docker compose exec -T postgres psql -U postgres payload-portfolio < local.sql
```

Once it works, `docker volume rm payload-portfolio_pgdata`.

### The schema drift test

[`tests/int/schemaDrift.int.spec.ts`](../../tests/int/schemaDrift.int.spec.ts)
runs with the integration suite, locally and in CI. It builds the database
from the migrations alone, asks Drizzle what it would change to match the
config, and fails with that SQL. So a schema change without its migration
fails CI, whether it comes from your config or from a Payload upgrade, and
the failure message is the migration's starting point
([`/new-migration`](../ai/skills.md#new-migration-slug)). Column defaults are
ignored: Payload applies them itself.

## E2E tests

A Postgres service with the database of `.env.e2e`
(`payload-portfolio-e2e-test`). Playwright's web server,
[`tests/e2e/serve.ts`](../../tests/e2e/serve.ts), builds the database from
the migrations, seeds the content of `tests/e2e/fixtures.ts` (images and a
video included, written to `.e2e-uploads/`), then runs
`next build` (into `.next-e2e`) and `next start` on port 3100: the same
production build Vercel deploys.

- **Projects**: `chromium` (desktop) runs everything; `mobile-safari`
  (iPhone 15 on WebKit) runs the navigation and mobile-menu specs. Both
  browsers are installed with `playwright install --with-deps chromium webkit`.
  WebKit doesn't install on the maintainer's Mac, so CI is the only place it
  runs: see [`webkit-reviewer`](../ai/subagents.md#webkit-reviewer).
- **Retries**: 2 on CI. A test that passes on retry is marked flaky in the
  log: [`/flaky`](../ai/skills.md#flaky-e2eunitint---repeat-n) hunts them.
- **Report**: always uploaded as the `playwright-report` artifact, kept 7
  days, with a video, a screenshot and a full trace for each failure.
  Download it, then `pnpm exec playwright show-report <folder>`.

## Lighthouse

Not a CI job any more: in 25 runs it missed a budget once, on a simulated
blocking time (222 ms for 200), and it ran a second production build on every
PR. Run it by hand before a release, or after a change that adds JavaScript
(`/audit --local` runs its own Lighthouse through chrome-devtools, without
these budgets).
[`lighthouserc.cjs`](../../lighthouserc.cjs) measures three pages, three runs
each, on the seeded production build of
[`tests/e2e/serve.ts`](../../tests/e2e/serve.ts), and keeps the median run.

- **Budgets**: performance score, accessibility score, largest contentful
  paint, layout shift, blocking time, script weight and total weight. They only
  warn, in the output of `pnpm lighthouse`; the reports land in
  `lighthouse-report/`.
- **Real throttling**: the network and the CPU are slowed down for real
  (`throttlingMethod: 'devtools'`). Lighthouse's default simulates it, and
  missed a hero photo that waited for JavaScript.
- **What it doesn't say**: the seeded images are generated, about the weight of
  real ones. The numbers compare one version with the next; real visitors are
  in Speed Insights, on Vercel.
- **`pnpm dlx`, not a dependency**: `@lhci/cli` would add about 200 packages
  and 8 audit findings, for a tool that never ships. The version is pinned in
  the `lighthouse` script of `package.json`, so Dependabot doesn't follow it:
  bump it by hand.

To find what grew, `pnpm analyze` opens Next's bundle analyzer. Run
`pnpm lighthouse` locally with Postgres up: it uses port 3100 and the e2e
database.

## Knip

`pnpm knip` fails on an unused file, dependency or export. Since this is the
required Lint job, a false positive blocks a merge: declare it in
[`knip.jsonc`](../../knip.jsonc), which already says why `prettier`,
`tests/e2e/prepare.ts` and the motion tokens stay.

## Reading a red run

```sh
gh pr checks <n>
gh run view <run-id> --log-failed | grep -iE -m20 "error|failed|✘|expected"
```

An infrastructure failure (font download, npm registry, network, runner)
that is green on `staging` for the same code is worth one rerun
(`gh run rerun <run-id> --failed`). If it fails again, it's real. `/ship-portfolio`
does exactly this when it follows a PR's CI.
