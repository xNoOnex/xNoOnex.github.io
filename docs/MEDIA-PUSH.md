# Media & File Pipeline

Everything you need to push images and APKs into this repo from any device.

---

## 1. Where everything lives

| What | Repo path | Live URL |
|---|---|---|
| Images | `public/media/images/` | `https://sovereigntyisprivacy.com/media/images/<file>` |
| APKs | `public/downloads/apks/` | `https://sovereigntyisprivacy.com/downloads/apks/<file>` |
| Manifest | `public/media/manifest.json` | `https://sovereigntyisprivacy.com/media/manifest.json` |

- **Repository:** `xNoOnex/xNoOnex.github.io`
- **Branch:** `main`
- **Immutable (cannot be deleted):** `public/media/images/`
- **Deletable:** `public/downloads/apks/`

APKs are keyed by `app` — one APK per app, always the newest. The `app` value
must match an id from `src/data/site.js` (`APPS` array):

```
sovereign-tools
tools-of-the-trade
sovereign-memory
digital-dd-companion
sovereign-jigsaw
```

`manifest.json` is the index the site reads at runtime. Shape:

```json
{
  "images": [
    { "id": "...", "file": "...", "title": "...", "size": 1234, "addedAt": "ISO" }
  ],
  "apks": [
    { "id": "...", "app": "sovereign-tools", "file": "...", "title": "...", "size": 1234, "addedAt": "ISO" }
  ]
}
```

---

## 2. Token setup (one time)

1. Go to <https://github.com/settings/personal-access-tokens/new>
2. **Token name:** anything (e.g. `site-upload`)
3. **Resource owner:** `xNoOnex`
4. **Repository access:** Only select repositories → `xNoOnex.github.io`
5. **Permissions:** Repository permissions → **Contents: Read and write**
   — nothing else needed
6. **Expiration:** whatever you'll remember to renew
7. Generate, copy the `github_pat_...` value
8. On the site → **Site Controls → GitHub Upload Token** → paste → **Save**

The token is stored in this browser's `localStorage` under `sovereign_gh_token`.
It is sent only to `api.github.com`.

> **Do not** use a classic `ghp_` token with full `repo` scope. A leaked one can
> touch every repository you own. Fine-grained, single repo, Contents only.

If the token expires or is revoked, the uploader shows the raw GitHub error in the
file row. Clear and re-save a fresh one.

---

## 3. Push from the browser

The upload UI is hidden from the public site by default. Unlock it first:

- **Unlock:** open the site with `?admin` appended — e.g. `https://sovereigntyisprivacy.com/?admin`
- Once unlocked, it sticks in `localStorage` on that browser until you lock it again
- **Lock:** visit `?admin=0`, or click the `admin · exit` badge in the Site Controls heading

Then:

**For images:**
1. Open the site with `?admin` on that browser
2. **Upload Images** → **Choose image(s)** → pick one or more
3. **Upload**

**For an app's APK:**
1. Open the site with `?admin` on that browser
2. Find the app card
3. Click **Upload APK** (or **Replace** if one exists)
4. Pick the `.apk` file

Each file is committed separately with its own `manifest.json` update. The row shows
`Encoding… → Reading manifest… → Uploading to GitHub… → ✓`.

The site updates immediately in your browser, but the **public site** updates only
after CI finishes — roughly 60–120 seconds.

**Note:** the file picker opens your phone's storage. If you can't see a file, it may
be inside `Android/data/...` which Android hides from pickers — move it to `Download/`
first.

---

## 4. Push from the command line (preferred for big files)

Requires a clone of the repo with push access already configured.

```bash
# images
bash scripts/push-media.sh image ~/photos/rig.jpg "Night Rig"

# apks — app-id (4th arg) is REQUIRED so the download shows on the right card
bash scripts/push-media.sh apk ./app-release.apk "Sovereign Tools" sovereign-tools
```

What it does:

1. Validates the file extension against the type
2. Generates a unique repo-safe filename: `slug-<timestamp><rand>.<ext>`
3. Copies the file into the correct folder
4. Appends (or replaces, for APKs) the manifest entry via `node`
5. `git add` → `git commit` → `git pull --rebase --autostash origin main` → `git push`

Works fine in Termux. No token needed — it uses your normal git credentials.

**If the final push fails**, you'll have a local commit sitting there. Fix whatever
git wanted (usually a `git pull --rebase`) and run `git push origin main` by hand.
Nothing is lost.

---

## 5. Push by hand (raw git)

### Image

```bash
# 1. copy the file in
cp ~/photo.jpg public/media/images/night-rig.jpg

# 2. edit the manifest
$EDITOR public/media/manifest.json
# add to "images":
# { "id": "unique-string", "file": "night-rig.jpg", "title": "Night Rig",
#   "size": 123456, "addedAt": "2026-01-01T00:00:00.000Z" }

# 3. commit and push
git add public/media/images/night-rig.jpg public/media/manifest.json
git commit -m "Add image: night-rig.jpg"
git push origin main
```

### APK

```bash
# 1. copy the file in
cp ./app-release.apk public/downloads/apks/sovereign-tools.apk

# 2. edit the manifest
$EDITOR public/media/manifest.json
# remove any existing entry whose "app" is "sovereign-tools"
# add to "apks":
# { "id": "unique-string", "app": "sovereign-tools",
#   "file": "sovereign-tools.apk", "title": "Sovereign Tools",
#   "size": 123456, "addedAt": "2026-01-01T00:00:00.000Z" }

# 3. commit and push
git add public/downloads/apks/sovereign-tools.apk public/media/manifest.json
git commit -m "Add APK: sovereign-tools.apk"
git push origin main
```

Filenames must be URL-safe: lowercase, no spaces. `scripts/push-media.sh` handles
this automatically; by hand, use `a-z 0-9 . - _` only.

---

## 6. Size limits

| Limit | Value | Notes |
|---|---|---|
| GitHub hard maximum | 100 MB | Above this, the push is rejected outright |
| Uploader cap | 90 MB | Leaves headroom for the manifest commit |
| Warning threshold | 50 MB | GitHub starts warning; Pages gets sluggish |

APKs are uncompressed — GitHub stores them as raw binary. A 60 MB APK pushes the repo
toward the warning line fast. Keep signed release APKs as small as practical.

Git stores **every version** of every file forever. Deleting a commit does not
actually free the space.

---

## 7. Immutability — why images can't be deleted

Two separate mechanisms, so it's not just a UI promise:

**A. No delete control.** `src/components/Gallery.jsx` renders images read-only. Only
the per-app APK slot in `ApkSlot.jsx` has a delete button.

**B. CI guard.** `.github/workflows/deploy.yml` runs `scripts/guard-media.sh` before
every build. The script:

1. Diffs `HEAD~1..HEAD` with `--diff-filter=D --no-renames`
2. For every deleted path under `public/media/images/`
3. Runs `git checkout HEAD~1 -- <path>`
4. Commits as `github-actions[bot]` and pushes to `main`

The build then proceeds using the restored files, so the deploy always contains them.

Because `GITHUB_TOKEN`-authored pushes do **not** re-trigger workflows, the guard
commit doesn't loop — the same run continues and deploys.

`--no-renames` is deliberate: a rename counts as delete + add, so the original file is
still restored at its old path. You never lose a file to a rename.

APKs are the opposite — they're replaceable and deletable on purpose.

---

## 8. Undo / manual restore

If a protected image was deleted outside of `main` (a feature branch, or before the
workflow was active), restore it by hand:

```bash
git log --oneline -- public/media/images/            # find the commit that had it
git checkout <commit-sha> -- public/media/images/<file>
git commit -m "Restore <file>"
git push origin main
```

See every image ever committed, even ones no longer present:

```bash
git log --diff-filter=D --name-only -- public/media/images/
```

Recover a deleted file to a different path without touching history:

```bash
git show <commit-sha>:public/media/images/<file> > /tmp/recovered.jpg
```

---

## 9. Troubleshooting

| Symptom | Cause | Fix |
|---|---|---|
| `403` on first upload | Token lacks write permission | Recreate with **Contents: Read and write** on this repo only |
| `401` on first upload | Token expired or revoked | Generate a new one, clear and re-save |
| `422` / `409` in the uploader | Branch moved during upload | The client retries automatically; if it still fails, retry the upload |
| Upload hangs | Browser base64 memory ceiling | Use `scripts/push-media.sh` instead |
| APK doesn't appear on the card | Manifest entry missing `app`, or `app` doesn't match any id in `APPS` | Check manifest; the ids are listed at the top of this doc |
| Upload succeeds, site doesn't change | CI still running, or Pages source is wrong | Check the Actions tab; Settings → Pages → Source = **GitHub Actions** |
| Deploy job fails at "Deploy to GitHub Pages" | Pages source still on the `gh-pages` branch | Settings → Pages → Source → **GitHub Actions** |
| Image 404 on the live site | `manifest.json` has an entry but the file commit failed, or vice versa | Check the last commit's file list; uploads normally commit both atomically |
| Guard commit appears on every push | Nothing — it only runs when media was actually deleted | Inspect the commit message: `chore: restore deleted protected media` |
| File picker shows no `.apk` files on Android | File is inside `Android/data/...` which pickers hide | Move the file to `Download/` and re-pick |

---

## 10. Quick reference

```bash
# local dev
npm run dev
npm run build
npm run lint

# media
npm run media:guard                                          # immutability guard locally
bash scripts/push-media.sh image <file> [title]              # push an image
bash scripts/push-media.sh apk <file> [title] <app-id>       # push an APK

# inspect history
git log --oneline -- public/media/
git log --diff-filter=D --name-only -- public/media/images/
```

App ids (needed for APK pushes):

```
sovereign-tools
tools-of-the-trade
sovereign-memory
digital-dd-companion
sovereign-jigsaw
```