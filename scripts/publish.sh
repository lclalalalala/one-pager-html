#!/usr/bin/env bash
# Publish skills from dev/ to release/ for distribution via `npx skills add`.
# Usage: scripts/publish.sh <skill-name>... | --all
set -euo pipefail

ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
DEV_DIR="$ROOT/dev"
RELEASE_DIR="$ROOT/release"

usage() {
  echo "Usage: $(basename "$0") <skill-name>... | --all" >&2
  echo "Available skills in dev/:" >&2
  find "$DEV_DIR" -mindepth 1 -maxdepth 1 -type d -exec basename {} \; | sed 's/^/  /' >&2
  exit 1
}

[ $# -ge 1 ] || usage

if [ "$1" = "--all" ]; then
  [ $# -eq 1 ] || usage
  skills=()
  while IFS= read -r dir; do
    skills+=("$(basename "$dir")")
  done < <(find "$DEV_DIR" -mindepth 1 -maxdepth 1 -type d | sort)
else
  skills=("$@")
fi

[ ${#skills[@]} -gt 0 ] || { echo "No skills found in dev/" >&2; exit 1; }

validate() {
  local name="$1" src="$2"
  local skill_md="$src/SKILL.md"

  if [ ! -f "$skill_md" ]; then
    echo "ERROR: $name: missing SKILL.md" >&2
    return 1
  fi

  local frontmatter
  frontmatter="$(awk 'NR==1 && $0!="---" {exit} NR==1 {next} /^---[[:space:]]*$/ {exit} {print}' "$skill_md")"
  if [ -z "$frontmatter" ]; then
    echo "ERROR: $name: SKILL.md has no YAML frontmatter" >&2
    return 1
  fi

  local fm_name
  fm_name="$(printf '%s\n' "$frontmatter" | sed -n 's/^name:[[:space:]]*//p' | head -1 | tr -d '"'"'"'')"
  if [ "$fm_name" != "$name" ]; then
    echo "ERROR: $name: frontmatter name '$fm_name' does not match directory name" >&2
    return 1
  fi

  if ! printf '%s\n' "$frontmatter" | grep -q '^description:[[:space:]]*[^[:space:]]'; then
    echo "ERROR: $name: frontmatter missing non-empty description" >&2
    return 1
  fi

  if printf '%s\n' "$frontmatter" | grep -Eq '^[[:space:]]+internal:[[:space:]]*(true|"true"|1|"1")[[:space:]]*$'; then
    echo "ERROR: $name: marked metadata.internal — not for release" >&2
    return 1
  fi
}

publish() {
  local name="$1"
  local src="$DEV_DIR/$name" dst="$RELEASE_DIR/$name"

  if [ ! -d "$src" ]; then
    echo "ERROR: $name: not found in dev/" >&2
    return 1
  fi

  validate "$name" "$src" || return 1

  mkdir -p "$dst"
  rsync -a --delete \
    --exclude '.git/' \
    --exclude 'node_modules/' \
    --exclude '__pycache__/' \
    --exclude '.venv/' \
    --exclude '.DS_Store' \
    --exclude '*.log' \
    --exclude '.codegraph/' \
    "$src/" "$dst/"

  rm -f "$dst/.gitkeep"
  echo "Published: dev/$name -> release/$name"
}

failed=0
for skill in "${skills[@]}"; do
  publish "$skill" || failed=1
done

[ "$failed" -eq 0 ] || exit 1
echo "Done. Install with: npx skills add <owner>/one-pager-html --skill <name>"
