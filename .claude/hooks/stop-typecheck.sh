#!/bin/bash
# Runs the typecheck when a session stops with TypeScript/Vue changes in the
# working tree, so type errors surface before the maintainer reviews.
input=$(cat)

# Never loop: if this stop was already triggered by a hook, let it through.
printf '%s' "$input" | grep -q '"stop_hook_active":[[:space:]]*true' && exit 0

cd "$CLAUDE_PROJECT_DIR" || exit 0

# Only run when .ts/.vue files actually changed (tracked changes vs HEAD).
if git diff --quiet HEAD -- '*.ts' '*.tsx' '*.vue' 2>/dev/null \
  && [ -z "$(git ls-files --others --exclude-standard -- '*.ts' '*.tsx' '*.vue' 2>/dev/null)" ]; then
  exit 0
fi

out=$(pnpm run ci:typecheck 2>&1)
if [ $? -ne 0 ]; then
  {
    echo "Typecheck failed on the changed files; fix before finishing:"
    echo "$out" | tail -30
  } >&2
  exit 2
fi
exit 0
