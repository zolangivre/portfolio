# Domain docs

How skills should use this repo's domain documentation.

## Before exploring, read these

- `GLOSSARY.md` at the repo root.
- `docs/adr/`: the ADRs that touch the area you're about to work in.
- **Décisions** in `plans/README.md` (local, gitignored): product and design
  choices already settled. They bind like an ADR.

If one doesn't exist, proceed silently: don't flag it or suggest creating it.
`/domain-modeling` creates the first two when a term or a decision is settled.

## Use the glossary's vocabulary

Name domain concepts as `GLOSSARY.md` defines them, and avoid the synonyms it
rules out. A concept that's missing is either a word this project doesn't use
(reconsider) or a real gap (note it for `/domain-modeling`).

## Flag conflicts

If your output contradicts an ADR or a **Décision**, say so explicitly:

> _Contradicts ADR-0007 (…), but worth reopening because…_
