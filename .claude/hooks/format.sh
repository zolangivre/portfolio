#!/bin/bash
# PostToolUse (Edit|Write): lints, then formats, the file Claude just edited.
# Given paths as arguments (bash-edits.sh), does them all at once.
#
# - `eslint --fix` on code files: CI fails on lint errors, and catching them on
#   the edit costs a second instead of a round of /pre-pr. Errors left after
#   --fix go back to Claude (exit 2) so it fixes them; warnings pass.
# - Prettier with the repo's config. --ignore-unknown skips file types Prettier
#   has no parser for, and .prettierignore still applies
#   (src/migrations/index.ts stays in Payload's style).
#
# One hook, in this order: Claude Code runs a tool's hooks in parallel, and two
# of them rewriting the same file would race. Prettier runs last, so whatever
# --fix rewrote ends up formatted.
# Off in GitHub Actions: the agents there (security-sweep, claude-review) hold
# write tokens, and this hook would run node_modules and repo code next to
# them. CI runs its own checks.
[ "${GITHUB_ACTIONS:-}" = "true" ] && exit 0
files=("$@")
if [ $# -eq 0 ]; then
  file=$(jq -r '.tool_input.file_path // empty')
  [ -n "$file" ] && [ -f "$file" ] || exit 0
  files=("$file")
fi

cd "$CLAUDE_PROJECT_DIR" || exit 0
repo=$(pwd -P)

code=()
for file in "${files[@]}"; do
  case "$file" in
    "$CLAUDE_PROJECT_DIR"/* | "$repo"/*)
      case "$file" in *.ts | *.tsx | *.js | *.mjs | *.cjs) code+=("$file") ;; esac
      ;;
  esac
done
lint_failed=0
if [ ${#code[@]} -gt 0 ]; then
  # --no-warn-ignored: .next/, coverage/… are ignored by the config, quietly.
  pnpm exec eslint --fix --no-warn-ignored "${code[@]}" 1>&2 || lint_failed=1
fi

pnpm exec prettier --write --ignore-unknown --log-level=warn "${files[@]}"

[ "$lint_failed" = 0 ] || exit 2
