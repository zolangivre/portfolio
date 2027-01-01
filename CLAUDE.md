# Claude Code

The rules that hold everywhere in this repo. The how-to lives in the skills
(`.claude/skills/`) and in [docs/ai/](docs/ai/README.md).

- PRs target `staging`; the `staging → main` PR is the release. Never merge a
  PR and never push to `staging` or `main`: merging stays with Zolan.
- Commits follow Conventional Commits, in English (the `commit-msg` hook
  checks): release-please builds the CHANGELOG from them. PR titles are plain
  sentences.
- Migrations are written by hand (`/new-migration`): `payload migrate:create`
  is broken here.
- Never edit generated files: `src/payload-types.ts` (`pnpm generate:types`),
  `src/app/(payload)/admin/importMap.js` (`pnpm generate:importmap`),
  `pnpm-lock.yaml`, `CHANGELOG.md`.
- Text a visitor sees exists in French and English: follow the `i18n-copy`
  skill.
- WebKit doesn't install on this Mac: run the mobile e2e specs in Chromium
  emulation. CI runs the real WebKit.
- `docs/ai/` is in French only and `docs/agents/` (read by skills) in English
  only; every other doc is an `.md` / `.fr.md` pair, updated together (CI checks).
- Next.js 16 differs from your training data: read the guide in
  `node_modules/next/dist/docs/` before writing Next.js code (see `AGENTS.md`).
- Payload: start with `.claude/skills/payload/SKILL.md`, then its
  `reference/` folder.

## Agent skills

This repo's skills and agents come before a plugin's. While one of them runs
(`/feature`, `/ship-plan`, `/bug`, `/ship-portfolio`…), don't load the plugin
skill that does the same job: `mattpocock-skills:tdd`, `diagnosing-bugs`,
`code-review` or `pr`.

### Issue tracker

Specs and tickets are local files in `plans/` (gitignored), one plan per change; GitHub Issues is only for the production check's alerts. See `docs/agents/issue-tracker.md`.

### Domain docs

Single-context: `GLOSSARY.md` and `docs/adr/` at the repo root. See `docs/agents/domain.md`.
