#!/bin/sh
# Runs the tests related to what Claude edited during a turn, when it tries
# to stop.
#
#   turn-checks.sh record  (PostToolUse Edit|Write): notes the edited file.
#   turn-checks.sh stop    (Stop): `vitest related` on the unit and dom
#                          projects, for the source and test files noted
#                          (1 to 2 s, no database). The full suites stay
#                          with /pre-pr and CI.
#
# A failure on the first stop sends Claude back to work (exit 2). On the
# second (`stop_hook_active`), it's only reported: no loop. The list is
# cleared either way.
#
# Off for a session: CLAUDE_TURN_CHECKS=off in the `env` of
# .claude/settings.local.json.
# Off in GitHub Actions: the agents there (security-sweep, claude-review) hold
# write tokens, and this hook would run node_modules and repo code next to
# them. CI runs its own checks.
[ "${GITHUB_ACTIONS:-}" = "true" ] && exit 0
mode=$1
input=$(cat)
[ "${CLAUDE_TURN_CHECKS:-}" = "off" ] && exit 0
repo=$(cd "$CLAUDE_PROJECT_DIR" && pwd -P) || exit 0
session=$(printf '%s' "$input" | jq -r '.session_id // "default"')
# The id ends up in a file name: keep it to safe characters.
case "$session" in "" | *[!A-Za-z0-9_-]*) session=default ;; esac
# A private directory of this user's (macOS's TMPDIR already is); never a
# symlink someone else planted.
state="${TMPDIR:-/tmp}/payload-portfolio-claude-$(id -u)"
[ -L "$state" ] && exit 0
mkdir -p -m 700 "$state" 2>/dev/null
[ -d "$state" ] && [ -O "$state" ] || exit 0
list="$state/turn-$session.txt"

case "$mode" in
  record)
    f=$(printf '%s' "$input" | jq -r '.tool_input.file_path // empty')
    case "$f" in
      "$repo"/* | "$CLAUDE_PROJECT_DIR"/*) ;;
      *) exit 0 ;;
    esac
    grep -qxF "$f" "$list" 2>/dev/null || printf '%s\n' "$f" >>"$list"
    ;;

  stop)
    [ -s "$list" ] || exit 0
    files=$(cat "$list")
    rm -f "$list"
    second=$(printf '%s' "$input" | jq -r '.stop_hook_active // false')
    problems=""

    # No globbing: `[locale]` in a path is a pattern to sh.
    set -f
    set --
    for f in $files; do
      case "$f" in
        */src/*.ts | */src/*.tsx | */tests/unit/*.ts | */tests/dom/*.tsx) [ -f "$f" ] && set -- "$@" "$f" ;;
      esac
    done
    if [ $# -gt 0 ]; then
      cd "$CLAUDE_PROJECT_DIR" || exit 0
      if ! out=$(pnpm exec vitest related --run --project unit --project dom \
        --reporter=dot --passWithNoTests "$@" 2>&1); then
        problems="Tests related to the edited files fail (vitest related, unit + dom). Fix them before stopping:
$(printf '%s\n' "$out" | tail -n 40)"
      fi
    fi

    [ -n "$problems" ] || exit 0
    if [ "$second" = "true" ]; then
      jq -n --arg m "Turn checks still failing: $(printf '%s' "$problems" | head -n 1)" '{systemMessage: $m}'
      exit 0
    fi
    printf '%s\n' "$problems" >&2
    exit 2
    ;;
esac
exit 0
