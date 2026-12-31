#!/usr/bin/env bash
# Push an image or APK into the repo from any device (Termux, laptop, whatever).
#
# Usage:
#   bash scripts/push-media.sh <image|apk> <path-to-file> ["Title"] [app-id]
#
# Copies the file into the right folder, updates the manifest, commits, and
# pushes to main. Runs entirely locally.
#
# Examples:
#   bash scripts/push-media.sh image ~/photos/rig.jpg "Night Rig"
#   bash scripts/push-media.sh apk ./app-release.apk "Sovereign Tools" sovereign-tools
#
# "app-id" is only used for TYPE=apk. It must match an app's id from
# src/data/site.js (APPS array) so the site renders the download on the right
# card. Valid ids:
#   sovereign-tools, tools-of-the-trade, sovereign-memory,
#   digital-dd-companion, sovereign-jigsaw

set -euo pipefail

usage() {
  cat <<'EOF'
Usage: push-media.sh <image|apk> <path-to-file> ["Title"] [app-id]

  image   -> public/media/images/   (append-only, protected)
  apk     -> public/downloads/apks/ (deletable, one per app; needs app-id)

  app-id is required for apk. Valid ids:
    sovereign-tools
    tools-of-the-trade
    sovereign-memory
    digital-dd-companion
    sovereign-jigsaw
EOF
  exit 1
}

if [ "$#" -lt 2 ]; then
  usage
fi

TYPE="$1"
SRC_INPUT="$2"
TITLE="${3:-}"
APP_ID="${4:-}"

case "$TYPE" in
  image|apk) ;;
  *) echo "Unknown type: $TYPE" >&2; usage ;;
esac

if [ "$TYPE" = "apk" ] && [ -z "$APP_ID" ]; then
  echo "error: apk requires an app-id as the 4th argument." >&2
  echo "       e.g. bash scripts/push-media.sh apk app.apk \"Sovereign Tools\" sovereign-tools" >&2
  usage
fi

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
  (apk)   DIR="public/downloads/apks";  KEY="apks"   ;;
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

# If replacing an APK for the same app, remember its file so we can remove it.
OLD_APK_FILE=""
if [ "$TYPE" = "apk" ]; then
  OLD_APK_FILE="$(node --input-type=commonjs - "$APP_ID" <<'NODE'
const fs = require('node:fs');
const [appId] = process.argv.slice(2);
try {
  const m = JSON.parse(fs.readFileSync('public/media/manifest.json', 'utf8'));
  const existing = (m.apks || []).find((a) => a.app === appId);
  if (existing && existing.file) process.stdout.write(existing.file);
} catch {}
NODE
)"
fi

mkdir -p "$DIR"
cp "$SRC" "$DIR/$FILE"
SIZE="$(wc -c < "$DIR/$FILE" | tr -d ' ')"

[ -z "$TITLE" ] && TITLE="${BASENAME%.*}"

# Update manifest.json with node (available everywhere npm is).
node --input-type=commonjs - "$KEY" "$FILE" "$TITLE" "$SIZE" "$APP_ID" <<'NODE'
const fs = require('node:fs');
const [key, file, title, size, appId] = process.argv.slice(2);
const manifestPath = 'public/media/manifest.json';

let manifest;
try {
  manifest = JSON.parse(fs.readFileSync(manifestPath, 'utf8'));
} catch {
  manifest = { images: [], apks: [] };
}

if (!Array.isArray(manifest[key])) manifest[key] = [];

const entry = {
  id: `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
  file,
  title,
  size: Number(size),
  addedAt: new Date().toISOString(),
};

if (key === 'apks' && appId) {
  entry.app = appId;
  // Mirror the browser uploader: one APK per app, newest wins.
  manifest[key] = manifest[key].filter((a) => a.app !== appId);
}

manifest[key].push(entry);

fs.writeFileSync(manifestPath, JSON.stringify(manifest, null, 2) + '\n');
console.log(`Manifest updated: ${key} += ${file}${appId ? ` (app: ${appId})` : ''}`);
NODE

git add "$DIR/$FILE" public/media/manifest.json

if [ -n "$OLD_APK_FILE" ] && [ "$OLD_APK_FILE" != "$FILE" ] && [ -f "$DIR/$OLD_APK_FILE" ]; then
  git rm --quiet "$DIR/$OLD_APK_FILE"
  echo "Removed previous APK file for ${APP_ID}: ${OLD_APK_FILE}"
fi

git commit -m "Add ${TYPE}: ${FILE}"

# Refresh first so a stale local branch doesn't fail the push.
git pull --rebase --autostash origin "$BRANCH"
git push origin "$BRANCH"

LIVE_PATH="${DIR#public}"
echo
echo "Pushed: $DIR/$FILE"
echo "Live URL (after CI deploy): https://sovereigntyisprivacy.com${LIVE_PATH}/${FILE}"