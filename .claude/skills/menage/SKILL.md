---
name: menage
description: Housekeeping, git and files. Git — local branches merged or orphaned, remote branches of merged PRs, abandoned worktrees (yours and the agents'), open PRs gone quiet. Files — shipped plans, settled audits, unused code, dependencies, dictionary keys and CSS classes, generated folders, tool leftovers. Shows the list and asks before deleting anything. Ex. /menage, /menage fichiers, /menage git, or /menage --dry-run for the inventory only.
disable-model-invocation: true
argument-hint: '[--dry-run] [git|fichiers]'
---

# Housekeeping

Arguments: `$ARGUMENTS`. `--dry-run`: the inventory only, nothing is deleted.
`git`: branches, worktrees and PRs only (step 1). `fichiers`: files only
(step 2). Both by default.

Every `/feature`, `/bug` and `/ship-portfolio` leaves a work branch behind, locally and
on GitHub (the repo doesn't delete branches on merge). This clears them once
their PR is merged, without ever losing work that isn't pushed, and sorts out
the files nothing uses any more.

## Never touched

- `main`, `staging`, and the **current branch**.
- The bots' branches, `dependabot/…` and `release-please--…`, and the
  sweep's `chore/security-sweep`: their workflows manage them.
- A branch with **commits on no remote branch**
  (`git log <branch> --not --remotes --oneline`): maybe unpushed work. Report
  it, don't delete it.
- A worktree with uncommitted changes (`git -C <worktree> status --porcelain`).
- PRs: reported, never closed by this skill.
- `.env*`, `.claude/settings.local.json`, `node_modules/`, `media/` and
  `videos/` (the local site's uploads), the Docker volumes, and anything
  outside the repo.
- `src/migrations/`, the generated files and `CHANGELOG.md` (see `CLAUDE.md`).
- `plans/README.md`: its **Décisions** and **Backlog** feed `/feature` and
  `/ship-plan`. It gets additions, never deleted.
- `plans/textes-portfolio.md` (`/content-audit` reads it) and the newest
  `plans/.health/*.json` (`/audit health` compares with it).
- An ignored file that a versioned file or the Backlog names, like
  `scripts/backfill-media-*.ts`: git has no copy of it.

## 1. Git inventory

```sh
git fetch -q --prune origin
```

**Local branches** to offer:

- **merged** into `origin/staging` or `origin/main`:
  `git branch --merged origin/staging` (and `origin/main`);
- **merged on GitHub** although git doesn't see it (a squash or a rebase):
  `gh pr list --state merged --head <branch> --json number,mergedAt`. Its
  commits must also be pushed (rule above);
- **orphaned**: the remote branch is gone (`git branch -vv | grep ': gone]'`).
  Check a merged PR exists for it; otherwise treat it as unpushed work.

**Remote branches** to offer: heads of merged or closed PRs that still exist
on `origin`, bots' branches excepted.

```sh
gh pr list --state merged -L 200 --json headRefName --jq '.[].headRefName' | sort -u
gh pr list --state closed -L 200 --json headRefName,mergedAt --jq '.[] | select(.mergedAt == null) | .headRefName' | sort -u
git ls-remote --heads origin | awk '{print $2}' | sed 's#refs/heads/##'
```

A closed, unmerged PR's branch is offered with that said plainly: it may be
work set aside on purpose.

**Worktrees**: `git worktree list --porcelain`, including the agents' under
`.claude/worktrees/`.

- Those marked `prunable` (folder gone) go with `git worktree prune`.
- Those whose branch is merged are offered, after checking for local changes.

**Open PRs with no activity for more than 30 days**, bots excepted
(`gh pr list --state open --json number,title,updatedAt,author,headRefName`):
report only.

## 2. File inventory

`plans/`, `scripts/` and the generated folders are gitignored: **once deleted,
they're gone**. Open every plan and every audit before offering it; don't go
by its name, its date or the status it shows.

| Category                               | Where                                                                                                                                                                                                      | Offered when                                                                                                                                                                       |
| -------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Shipped plans                          | `plans/NNN-*.md` (`/ship-plan` normally deletes them)                                                                                                                                                      | the change is on `origin/staging` (`git log origin/staging --grep 'Plan: NNN'`, or its merged PR) **and** the code shows it. Never a plan in the **En cours** table                |
| Settled audits                         | `plans/audit-*.md`, `plans/sante-*.md`, `plans/textes-audit-*.md`                                                                                                                                          | every finding is fixed, set aside by a **Décision**, or in the **Backlog** with enough detail to do without the report. For the texts, ask whether they were pasted into the admin |
| Audit working files                    | `plans/.content-audit/`, `plans/.preview/<date>/`, `plans/.health/` except its newest `.json`                                                                                                              | the report they fed is settled or replaced by a newer one                                                                                                                          |
| Unused code and dependencies           | `pnpm knip`                                                                                                                                                                                                | Knip reports it and `git grep <name>` finds no use (script, skill, hook, workflow, config)                                                                                         |
| Unused dictionary keys and CSS classes | the two probes below: Knip sees neither                                                                                                                                                                    | the probe reports it and reading the code confirms it                                                                                                                              |
| Unused images                          | versioned images (`git ls-files`)                                                                                                                                                                          | `git grep` of the name **without its extension** finds nothing. Never `src/app/icon.png`: Next finds it by convention                                                              |
| Generated folders                      | `.next/`, `.next-e2e/`, `.e2e-uploads/`, `coverage/`, `playwright-report/`, `blob-report/`, `test-results/`, `lighthouse-report/`, `.lighthouseci/`, `.security/`, `.pnpm-store/` (the Docker container's) | they exist, and nothing of this repo is running (below)                                                                                                                            |
| Tool leftovers                         | ignored files in no row above (`git status --porcelain --ignored`), except `AGENTS.md`, `next-env.d.ts` and `*.tsbuildinfo`, which come back on their own                                                  | nothing in the repo uses them. Say which tool made them, or that you don't know                                                                                                    |

Any other document in `plans/` (an application, notes) is Zolan's: list it,
and offer it only as a choice of its own.

Versioned files are judged on `origin/staging`, not on the current branch: if
the two differ, run Knip and the probes in a temporary worktree or say which
branch they read. A file that an open PR or a worktree touches isn't offered.

**What's still open** in a plan or an audit (a finding not fixed, a box not
ticked) is checked in the code. If something is left, don't offer the file as
is: list the points and offer to copy them into the **Backlog** first. Also
check that no Backlog line points to the file without saying itself what
there is to do.

**Knip** runs through `pnpm knip`, never with `--fix` or
`--allow-remove-files`. CI runs it on every PR, so an empty result is normal.
`knip.jsonc` says what looks unused but isn't.

**Dictionary keys**, then **CSS classes**, that nothing names:

```sh
sed -n '/^export interface Dictionary/,/^}/p' src/lib/i18n/dictionary.ts \
  | grep -oE '^ +[A-Za-z]+\??:' | tr -d ' ?:' | sort -u \
  | while read -r k; do git grep -qw "$k" -- src ':!src/lib/i18n' || echo "$k"; done

git ls-files -z 'src/*.css' | xargs -0 grep -hoE '\.[a-zA-Z_][a-zA-Z0-9_-]*' \
  | sed 's/^\.//' | sort -u \
  | while read -r c; do git grep -qF -- "$c" -- 'src/*.ts' 'src/*.tsx' || echo "$c"; done
```

Both only give leads. A name also used for something else hides a dead key. A
class can be a library's (`yarl__…` is the lightbox's) or built from pieces
(`` `card-${size}` ``).

A Payload field, collection or global that nothing reads is **reported only**:
removing it changes the schema and loses data. That's a plan and a migration.

**What's running** in this repo (other projects may be running next to it):

```sh
root=$(git rev-parse --show-toplevel)
for p in $(pgrep -f 'next-server|next dev|next start|next build|playwright.* test( |$)'); do
  lsof -a -p "$p" -d cwd -Fn 2>/dev/null | grep -qxF "n$root" && ps -o pid=,command= -p "$p" | cut -c1-120
done
docker compose ps --status running payload
```

If something is, the generated folders aren't offered: say what's running.

## 3. Confirm

Two tables: `category | name | why | last activity` for git, and
`category | path | why | size | recoverable?` for files ("rebuilt", "in git
history" or "**lost**").

**With `--dry-run`, stop here.**

Then ask with `AskUserQuestion` (multiple choice) what to delete: local
branches, remote branches, worktrees, then files by category. A file that
would be lost gets its own choice; generated folders can be grouped, each one
named. A call takes four questions of four choices at most: do several rounds
if needed. Leave out an empty category. What isn't ticked stays.

## 4. Delete

Only what was confirmed. Git:

```sh
git branch -d <branch>                 # merged in git's sense
git branch -D <branch>                 # merged on GitHub only: PR merged and commits pushed
git push origin --delete <branch>      # remote branch
git worktree remove <path>             # worktree with no changes
git worktree prune
```

If `branch -d` refuses, git sees unmerged commits: don't force it without
checking the pushed-commits rule.

Files:

- **Ignored by git**: first copy into `plans/README.md` what has to be kept,
  then `rm` with every path written out, never a pattern (`*`).
- **Versioned** (code, dependencies, dictionary keys, CSS, images): on a
  `chore/menage-<date>` branch from `origin/staging`, along with their
  mentions in the docs. A dictionary key goes from the type and from both
  languages; a dependency goes with `pnpm remove <name>`. Then read
  `.claude/skills/ship-portfolio/SKILL.md` and follow it from step 2: checks,
  commit, PR into `staging` (Zolan merges). If the working tree isn't clean,
  don't stash anything: say so and leave this part.

## Report

What was deleted, by category, and the space freed. What was kept and why
(unpushed work, local changes, a closed PR's branch, a plan or audit with open
points: which ones). What was copied into `plans/README.md`. The Payload
fields nothing reads. The quiet PRs to look at.
