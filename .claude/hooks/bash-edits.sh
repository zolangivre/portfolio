#!/bin/bash
# Gives files written through Bash (heredoc, sed -i, python…) the treatment
# the other hooks give to Edit and Write. Claude Code only tells a hook which
# file changed for Edit and Write, and most of what Claude writes here goes
# through Bash: none of it was linted, formatted or tested.
#
#   bash-edits.sh mark  (PreToolUse Bash): notes when the command starts.
#   bash-edits.sh sync  (PostToolUse and PostToolUseFailure Bash): finds the
#                       files written since, then:
#     1. reports what protect-files.sh would have refused (too late to block);
#     2. regenerates Payload's types if the config changed;
#     3. ESLint --fix and Prettier, once for all the files;
#     4. notes them for turn-checks.sh.
#
# A file counts if git sees it as changed (or in a commit made by the command)
# and it was written after the mark: a checkout, a pull or another session's
# older work doesn't. Costs one `git status` when nothing changed. Not seen:
# what a background command writes after it was launched, and files git
# ignores (plans/).
#
# Off in GitHub Actions: the agents there (security-sweep, claude-review) hold
# write tokens, and this hook would run node_modules and repo code next to
# them. CI runs its own checks.
[ "${GITHUB_ACTIONS:-}" = "true" ] && exit 0
mode=$1
input=$(cat)
hooks=$(cd "$(dirname "$0")" && pwd -P)
# shellcheck source=_state.sh
. "$hooks/_state.sh" || exit 0
id=$(printf '%s' "$input" | jq -r '.tool_use_id // empty')
case "$id" in "" | *[!A-Za-z0-9_-]*) exit 0 ;; esac
marker="$state/bash-$id"

if [ "$mode" = mark ]; then
  date +%s >"$marker"
  # Marks left by commands that were refused or interrupted.
  find "$state" -maxdepth 1 -name 'bash-*' -mmin +1440 -delete 2>/dev/null
  exit 0
fi

[ -f "$marker" ] || exit 0
trap 'rm -f "$marker"' EXIT
cd "$repo" || exit 0
start=$(cat "$marker")
base=$(git merge-base origin/staging HEAD 2>/dev/null || git rev-parse HEAD 2>/dev/null) || exit 0

written() { [ -f "$1" ] && [ -n "$(find "$1" -newer "$marker" 2>/dev/null)" ]; }

files=()
add() {
  local f
  written "$1" || return
  for f in "${files[@]}"; do [ "$f" = "$1" ] && return; done
  files+=("$1")
}
while IFS= read -r -d '' entry; do
  case "${entry:0:2}" in
    # Conflicts: the file is full of markers, leave it alone.
    DD | AU | UD | UA | DU | AA | UU) ;;
    # A rename is followed by its old name, which no longer exists: add() drops it.
    *) add "${entry:3}" ;;
  esac
done < <(git status --porcelain=v1 -z -uall 2>/dev/null)
# Written and committed by the same command.
if [ "$(git log -1 --format=%ct 2>/dev/null || echo 0)" -ge "$start" ]; then
  while IFS= read -r -d '' f; do add "$f"; done < <(
    git log --since="@$((start - 1))" --no-merges --name-only --format= -z "$base..HEAD" 2>/dev/null
  )
fi

problems=""
report() { problems="$problems
- $1"; }
env_written() { report "$1 a été modifié : c'est à Zolan de le faire. S'il ne l'a pas demandé, dis-lui exactement quoi remettre."; }

# 1. What protect-files.sh refuses. git ignores .env and .env*.local: look at
# them directly. The tracked ones (.env.test, .env.e2e) come with a checkout,
# so they only count when git sees them as changed.
for f in .env .env.*; do
  written "$f" && ! git ls-files --error-unmatch -- "$f" >/dev/null 2>&1 &&
    [ "$f" != .env.example ] && env_written "$f"
done
edited=()
for f in "${files[@]}"; do
  case "$f" in
    # Written by pnpm add, generate:types or generate:importmap, which are the
    # right way to change them: nothing to report, and Prettier would rewrite
    # what the tool produced.
    pnpm-lock.yaml | src/payload-types.ts | 'src/app/(payload)/admin/importMap.js') continue ;;
    CHANGELOG.md | .release-please-manifest.json)
      report "$f est géré par release-please à partir des messages de commit : annule ce changement."
      continue
      ;;
    .env.example) ;;
    .env | .env.*)
      git ls-files --error-unmatch -- "$f" >/dev/null 2>&1 && env_written "$f"
      continue
      ;;
    package.json)
      before=$(git show "$base:$f" 2>/dev/null | jq -r '.version // empty' 2>/dev/null)
      after=$(jq -r '.version // empty' "$f" 2>/dev/null)
      [ -n "$before" ] && [ -n "$after" ] && [ "$before" != "$after" ] &&
        report "Le champ version de package.json est géré par release-please : remets $before."
      ;;
  esac
  edited+=("$f")
done

if [ ${#edited[@]} -gt 0 ]; then
  # 2. Before formatting, which would make every file newer than the types.
  for f in "${edited[@]}"; do
    case "$f" in
      src/collections/* | src/globals/* | src/fields/* | src/payload.config.ts)
        # Skipped when the command already regenerated them itself.
        [ src/payload-types.ts -nt "$f" ] && continue
        out=$(jq -n --arg f "$repo/$f" '{tool_input: {file_path: $f}}' |
          "$hooks/generate-types.sh" 2>&1) || report "$out"
        break
        ;;
    esac
  done

  # 3. Lint and format.
  out=$("$hooks/format.sh" "${edited[@]/#/$repo/}" 2>&1 </dev/null) || report "ESLint, à corriger :
$(printf '%s\n' "$out" | tail -n 40)"

  # 4. Related tests at the end of the turn.
  for f in "${edited[@]}"; do
    jq -n --arg s "$session" --arg f "$repo/$f" '{session_id: $s, tool_input: {file_path: $f}}' |
      "$hooks/turn-checks.sh" record
  done
fi

[ -z "$problems" ] && exit 0
printf 'Fichiers écrits par cette commande (.claude/hooks/bash-edits.sh) :%s\n' "$problems" >&2
exit 2
