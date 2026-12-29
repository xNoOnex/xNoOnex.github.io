# sovereigntyisprivacy.com

Static site: project deployments, an append-only media archive, and APK downloads.
React + Vite, built and deployed to GitHub Pages by GitHub Actions on every push to `main`.

## Stack

- React 19 + Vite
- lucide-react for icons
- No backend. No database. No analytics. No tracking.

## Architecture: where the data lives

The site has no server. "Uploads" are commits — the browser talks to the GitHub API
with a fine-grained personal access token you supply at runtime.

```
public/
  CNAME                          custom domain
  favicon.svg                    favicon
  gallery-empty.png              empty-state illustration
  media/
    manifest.json                index of every uploaded file (append-only)
    images/                      uploaded images   (protected, cannot be deleted)
    videos/                      uploaded videos   (protected, cannot be deleted)
  downloads/
    apks/                        uploaded APKs     (deletable)
```

`public/` is copied verbatim into `dist/` by Vite, so `fetch('/media/manifest.json')`
works at runtime and new files appear without any app code changing.

## Admin mode

The upload UI is hidden from the public page. Only you need it — visitors just want to
browse the gallery.

**Unlock:** visit the site with `?admin` appended — e.g.
`https://sovereigntyisprivacy.com/?admin`. The flag sticks via `localStorage` on that
browser, so you only need to do this once per device.

**Lock:** visit `?admin=0`, or click the `admin · exit` badge at the top of Site
Controls. Clears the flag and returns the page to its public layout.

While admin is on, you see:
- **Upload Files** panel (image / video / APK)
- **Site Controls** section (GitHub token field + Site Details panel)

Anyone who lands on `?admin` without a token just sees an empty upload form. The real
gatekeeper is the token — and that lives only in your browser's `localStorage`, never
compiled into the site. Visitors can see the *form*, they can't commit anything.

## Uploading

Two ways:

**1. In the browser.** Open the site, save a GitHub token in
**Site Controls → GitHub Upload Token**, then use the **Upload Files** panel.
Each file is one commit: the blob and an updated `manifest.json` land together.

**2. From a terminal.** `scripts/push-media.sh` copies the file into the right folder,
appends the manifest entry, commits, and pushes. Better for large videos, since it
skips the browser's base64 memory ceiling entirely.

```bash
bash scripts/push-media.sh image ~/photos/rig.jpg "Night Rig"
bash scripts/push-media.sh video ./clip.mp4 "Test Drive"
bash scripts/push-media.sh apk   ./app-release.apk "Sovereign Tools 1.2"
```

Full reference: [`docs/MEDIA-PUSH.md`](docs/MEDIA-PUSH.md).

## Immutability

Images and videos **cannot be deleted**. Two mechanisms enforce it:

1. **No delete path in the UI.** `Gallery.jsx` has no delete control; only APKs do.
2. **CI guard.** `.github/workflows/deploy.yml` runs `scripts/guard-media.sh` before
   every build. It diffs `HEAD~1..HEAD` and restores any deleted file under
   `public/media/images/` or `public/media/videos/`, committing it back and continuing.

So even a manual deletion through the GitHub web UI is self-healing — it comes back
on the next Actions run.

## Deploy pipeline

`.github/workflows/deploy.yml` runs on every push to `main`:

1. Checkout (`fetch-depth: 2` — the guard needs the parent commit)
2. `scripts/guard-media.sh` — restore any deleted protected media
3. `npm ci` → `npm run build`
4. Upload `dist/` as a Pages artifact
5. Deploy via `actions/deploy-pages`

**One-time setting:** Repo → Settings → Pages → Source must be **GitHub Actions**.
If it's still set to "Deploy from a branch" (`gh-pages`), the deploy job fails.

## Local development

```bash
npm install
npm run dev        # http://localhost:5173
npm run build      # -> dist/
npm run lint
```

`npm run media:guard` runs the immutability guard locally. `npm run media:push` is a
convenience wrapper for `scripts/push-media.sh`.

## Requirements & limits

- Files over **100 MB** are hard-rejected by GitHub. The uploader caps at 90 MB.
- Videos want to be **≤ 50 MB** — H.264 MP4, 720p. GitHub warns above that, and git
  stores every version forever, so a bloated repo slows every clone and eventually
  breaks Pages.
- The upload token should be fine-grained: **only** this repo, **Contents: Read and
  write**. Nothing else. It lives in browser `localStorage` as plain text.