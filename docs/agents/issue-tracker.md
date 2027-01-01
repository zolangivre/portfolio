# Issue tracker: `plans/`

Specs and tickets for this repo are local markdown files in `plans/`. Don't
create GitHub issues. The folder is gitignored because the repo is public: a
file there exists only on this disk, so never delete one without asking,
except where `/ship-plan` says to.

This file wins over a skill's own defaults:

- Where a skill names `.scratch/`, use `plans/`: `.scratch/` isn't gitignored,
  so files there could end up public.
- Where a skill brings its own ticket template, use the repo's plan template.
  Only a `plans/spec-<slug>.md` covering several plans keeps the skill's spec
  template.
- There are no triage labels: where a skill applies `ready-for-agent`, write
  `Status: TODO`.

## Conventions

- **Ticket**: one plan per change, `plans/NNN-<slug>.md`, written in French
  from `.claude/skills/ship-plan/plan-template.md`. Each one must make sense
  on its own to an agent with no context. **Target** and **Vérification** are
  required: `/ship-plan` refuses a plan without them.
- **Number**: the next one above every file in `plans/` and every `Plan: NNN`
  in `git log --all --grep '^Plan: ' --format=%B`. Shipped plans are deleted,
  so the files alone aren't enough.
- **Spec**: for a single change, the plan is the spec. For several, write
  `plans/spec-<slug>.md`, name it in each plan's **Problem**, and keep it
  until the last of them has shipped.
- **Status**: the plan's `Status` line: `TODO`, `IN PROGRESS` or `DONE`.
- **Index**: add a row to the **En cours** table of `plans/README.md`, in
  the order the plans should ship.
- **Blocking**: a `- **Blocked by**: NNN, NNN` line under `Status`. A blocker
  is cleared once its `Plan: NNN` commit is on `origin/staging`.
- **Comments**: append under a `## Comments` heading at the end of the file.
- **Not ready to plan**: one line under **Backlog** in `plans/README.md`, with
  `file:line`, why, and a severity.
- **Binding decisions**: **Décisions** in `plans/README.md`. Read them before
  writing a spec or a ticket.

## When a skill says "publish to the issue tracker"

Write the plan file and add its row to **En cours**. Zolan ships it with
`/ship-plan NNN`, which also retires the file.

## When a skill says "fetch the relevant ticket"

Read `plans/NNN-*.md`. If it's gone, it has shipped: read its commit with
`git log --all --grep '^Plan: NNN'`.

## Wayfinding operations

Used by `/wayfinder`. These tickets are questions, not changes, so they get
their own folder and don't use plan numbers.

- **Map**: `plans/<effort>/map.md` (Notes / Decisions so far / Fog).
- **Child ticket**: `plans/<effort>/NN-<slug>.md`, from `01`, with a `Type:`
  line (`research`/`prototype`/`grilling`/`task`) and a `Status:` line
  (`open`/`claimed`/`resolved`).
- **Blocking**: a `Blocked by: NN, NN` line; clear when all are `resolved`.
- **Frontier**: the first file by number that is `open` and not blocked.
- **Claim**: set `Status: claimed` before any work.
- **Resolve**: add the answer under `## Answer`, set `Status: resolved`, and
  link it under `## Decisions so far` in `map.md`.
