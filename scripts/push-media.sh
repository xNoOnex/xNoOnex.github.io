#!/usr/bin/env bash
# Push a media file into the repo from any device (Termux, laptop, whatever).
#
# Usage:
#   bash scripts/push-media.sh <image|video|apk> <path-to-file> ["Title"]
#
# Copies the file into the right folder, appends a manifest entry,
# commits, and pushes to main. Runs entirely locally, so multi-megabyte
# videos work fine.
#
# Examples:
#   bash scripts/push-media.sh image ~/photos/rig.jpg "Night Rig"
#   bash scripts/push-media.sh video ./clip.mp4 "Test Drive"
#   bash scripts/push-media.sh apk ./app-release.apk "Sovereign Tools 1.2"

set -euo pipefail

usage() {
  cat <<'EOF'
Usage: push-media.sh <image|video|apk> <path-to-file> ["Title"]

  image   -> public/media/images/   (append-only, protected)
  video   -> public/media/videos/   (append-only, protected)
  apk     -> public/downloads/apks/ (deletable)
EOF
  exit 1
}

if [ "$#" -lt 2 ]; then
  usage
fi

TYPE="$1"
SRC_INPUT="$2"
TITLE="${3:-}"

case "$TYPE" in
  image|video|apk) ;;
  *) echo "Unknown type: $TYPE" >&2; usage ;;
esac

# Resolve source to an absolute path BEFORE we cd anywhere.
if [ ! -f "$SRC_INPUT" ]; then
  echo "File not found: $SRC_INPUT" >&2
  exit 1
fi
SRC_DIR="$(cd "$(dirname "$SRC_INPUT")" && pwd)"
SRC="$SRC_DIR/$(basename "$SRC_INPUT")"
BASENAME="$(basename "$SRC_INPUT")"
BASENAME_LC="$(echo "$BASENAME" | tr '[:upper:]' '[:lower:]')"

# Validate extension per type.
case "$TYPE" in
  image)
    if ! [[ "$BASENAME_LC" =~ \.(jpg|jpeg|png|gif|webp|avif|svg|bmp)$ ]]; then
      echo "Not an image: $BASENAME" >&2
      exit 1
    fi
    ;;
  video)
    if ! [[ "$BASENAME_LC" =~ \.(mp4|webm|mov|m4v|ogv)$ ]]; then
      echo "Not a video: $BASENAME" >&2
      exit 1
    fi
    ;;
  apk)
    if [[ "$BASENAME_LC" != *.apk ]]; then
      echo "Not an APK: $BASENAME" >&2
      exit 1
    fi
    ;;
esac

BRANCH="main"

case "$TYPE" in
  image) DIR="public/media/images";    KEY="images" ;;
  video) DIR="public/media/videos";    KEY="videos" ;;
  apk)   DIR="public/downloads/apks";  KEY="apks"   ;;
esac

REPO_ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
cd "$REPO_ROOT"

if [ -n "$(git status --porcelain)" ]; then
  echo "Warning: working tree has uncommitted changes. Proceeding anyway." >&2
fi

# Build a unique repo-safe filename: slug-<ts><rand>.<ext>
DOT_INDEX="${BASENAME##*.}"
if [ "$DOT_INDEX" = "$BASENAME" ]; then
  EXT=""
else
  EXT="$(echo "$DOT_INDEX" | tr '[:upper:]' '[:lower:]')"
fi

SLUG="$(echo "${BASENAME%.*}" \
  | tr '[:upper:]' '[:lower:]' \
  | tr -c 'a-z0-9._-' '-' \
  | sed 's/-\+/ /g; s/ /-/g' \
  | sed 's/^[-.]\+//; s/[-.]\+$//')"
[ -z "$SLUG" ] && SLUG="file"

STAMP="$(date +%s)$RANDOM"
if [ -n "$EXT" ]; then
  FILE="${SLUG}-${STAMP}.${EXT}"
else
  FILE="${SLUG}-${STAMP}"
fi

mkdir -p "$DIR"
cp "$SRC" "$DIR/$FILE"
SIZE="$(wc -c < "$DIR/$FILE" | tr -d ' ')"

[ -z "$TITLE" ] && TITLE="${BASENAME%.*}"

# Update manifest.json with node (available everywhere npm is).
node --input-type=commonjs - "$KEY" "$FILE" "$TITLE" "$SIZE" <<'NODE'
const fs = require('node:fs');
const [key, file, title, size] = process.argv.slice(2);
const manifestPath = 'public/media/manifest.json';

let manifest;
try {
  manifest = JSON.parse(fs.readFileSync(manifestPath, 'utf8'));
} catch {
  manifest = { images: [], videos: [], apks: [] };
}

if (!Array.isArray(manifest[key])) manifest[key] = [];
manifest[key].push({
  id: `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
  file,
  title,
  size: Number(size),
  addedAt: new Date().toISOString(),
});

fs.writeFileSync(manifestPath, JSON.stringify(manifest, null, 2) + '\n');
console.log(`Manifest updated: ${key} += ${file}`);
NODE

git add "$DIR/$FILE" public/media/manifest.json
git commit -m "Add ${TYPE}: ${FILE}"

# Refresh first so a stale local branch doesn't fail the push.
git pull --rebase --autostash origin "$BRANCH"
git push origin "$BRANCH"

LIVE_PATH="${DIR#public}"
echo
echo "Pushed: $DIR/$FILE"
echo "Live URL (after CI deploy): https://sovereigntyisprivacy.com${LIVE_PATH}/${FILE}"