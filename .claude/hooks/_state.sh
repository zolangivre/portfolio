# Sourced by the hooks that remember something between two calls (bash-edits,
# turn-checks). Expects $input, the hook's JSON. Sets:
#   repo     the project, as a physical path
#   session  the session id, safe in a file name
#   state    a private directory of this user's
# Returns 1 when there is nowhere safe to write: the caller then exits quietly.
repo=$(cd "$CLAUDE_PROJECT_DIR" 2>/dev/null && pwd -P) || return 1
session=$(printf '%s' "$input" | jq -r '.session_id // "default"' 2>/dev/null)
# The id ends up in a file name: keep it to safe characters.
case "$session" in "" | *[!A-Za-z0-9_-]*) session=default ;; esac
# macOS's TMPDIR is already per user; never a symlink someone else planted.
state="${TMPDIR:-/tmp}/payload-portfolio-claude-$(id -u)"
[ -L "$state" ] && return 1
mkdir -p -m 700 "$state" 2>/dev/null
[ -d "$state" ] && [ -O "$state" ] || return 1
