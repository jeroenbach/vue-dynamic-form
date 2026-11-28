#!/bin/bash
# Auto-formats a just-edited source file so formatting noise never reaches the diff.
input=$(cat)
file=$(printf '%s' "$input" | node -e "let s='';process.stdin.on('data',d=>s+=d).on('end',()=>{try{const j=JSON.parse(s);process.stdout.write((j.tool_input&&(j.tool_input.file_path||''))||'');}catch{}})")

case "$file" in
  */node_modules/*|*/dist/*|*/.vitepress/cache/*|*/coverage/*) exit 0 ;;
  *.ts|*.tsx|*.js|*.mjs|*.vue|*.md) ;;
  *) exit 0 ;;
esac

cd "$CLAUDE_PROJECT_DIR" || exit 0
[ -x ./node_modules/.bin/eslint ] || exit 0
./node_modules/.bin/eslint --fix "$file" >/dev/null 2>&1
exit 0
