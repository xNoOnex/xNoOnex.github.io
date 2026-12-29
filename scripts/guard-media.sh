#!/usr/bin/env bash
# Restores any file deleted from protected media folders between HEAD~1 and HEAD.
# Idempotent: skips when there is no parent commit or nothing was deleted.
#
# Protected:
#   public/media/images/*
#   public/media/videos/*
#
# Not protected (deletable by design):
#   public/downloads/apks/*
#
# Used by .github/workflows/deploy.yml; safe to run locally too.

set -euo pipefail

PROTECTED_DIRS=(
  "public/media/images"
  "public/media/videos"
)

# If this is the first commit there's nothing to diff against.
if ! git rev-parse --verify HEAD~1 >/dev/null 2>&1; then
  echo "guard-media: no parent commit, nothing to guard."
  exit 0
fi

# Deleted paths between parent and HEAD. --no-renames makes a rename count
# as a delete+add so the original file still gets restored (never lost).
mapfile -t deleted < <(
  git diff --name-only --diff-filter=D --no-renames HEAD~1 HEAD -- "${PROTECTED_DIRS[@]}"
)

if [ "${#deleted[@]}" -eq 0 ]; then
  echo "guard-media: no protected media deleted."
  exit 0
fi

echo "guard-media: detected ${#deleted[@]} deleted protected file(s)."

restored=0
for path in "${deleted[@]}"; do
  if git cat-file -e "HEAD~1:$path" 2>/dev/null; then
    git checkout HEAD~1 -- "$path"
    echo "  restored: $path"
    restored=$((restored + 1))
  else
    echo "  skipped (not in parent): $path"
  fi
done

if [ "$restored" -eq 0 ]; then
  echo "guard-media: nothing restored."
  exit 0
fi

TARGET_BRANCH="${GITHUB_REF_NAME:-main}"

git commit -m "chore: restore deleted protected media ($restored file(s))"
git push origin "HEAD:${TARGET_BRANCH}"

echo "guard-media: restored and pushed $restored file(s) to ${TARGET_BRANCH}."