// Single source of truth for repository details, paths, and API endpoints.
// Change the branch or repo here and every other module follows.

export const SITE = {
  owner: 'xNoOnex',
  repo: 'xNoOnex.github.io',
  branch: 'main',
  liveUrl: 'https://sovereigntyisprivacy.com',
  pagesUrl: 'https://xNoOnex.github.io',
};

export const SITE_SLUG = `${SITE.owner}/${SITE.repo}`;

// Repo-relative paths (what gets committed)
export const PATHS = {
  images: 'public/media/images',
  videos: 'public/media/videos',
  apks: 'public/downloads/apks',
  manifest: 'public/media/manifest.json',
};

// Browser-facing paths (what public/ becomes after Vite builds)
export const PUBLIC_PREFIX = {
  images: '/media/images/',
  videos: '/media/videos/',
  apks: '/downloads/apks/',
};

export const MANIFEST_URL = '/media/manifest.json';

export const API = {
  root: 'https://api.github.com',
  repo: `https://api.github.com/repos/${SITE.owner}/${SITE.repo}`,
  contents: (path) =>
    `https://api.github.com/repos/${SITE.owner}/${SITE.repo}/contents/${path}`,
  git: (path) =>
    `https://api.github.com/repos/${SITE.owner}/${SITE.repo}/git/${path}`,
};

export const TOKEN_KEY = 'sovereign_gh_token';

// GitHub hard-fails >100MB per file. 90MB ceiling leaves room for the manifest.
export const LIMITS = {
  hardMaxBytes: 90 * 1024 * 1024,
  warnBytes: 50 * 1024 * 1024,
};

export const MEDIA_TYPES = {
  image: {
    label: 'Image',
    manifestKey: 'images',
    dir: PATHS.images,
    prefix: PUBLIC_PREFIX.images,
    accept: 'image/*',
    deletable: false,
  },
  video: {
    label: 'Video',
    manifestKey: 'videos',
    dir: PATHS.videos,
    prefix: PUBLIC_PREFIX.videos,
    accept: 'video/*',
    deletable: false,
  },
  apk: {
    label: 'APK',
    manifestKey: 'apks',
    dir: PATHS.apks,
    prefix: PUBLIC_PREFIX.apks,
    accept: '.apk,application/vnd.android.package-archive',
    deletable: true,
  },
};

export const emptyManifest = () => ({ images: [], videos: [], apks: [] });