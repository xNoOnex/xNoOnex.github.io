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
  apks: 'public/downloads/apks',
  manifest: 'public/media/manifest.json',
};

// Browser-facing paths (what public/ becomes after Vite builds)
export const PUBLIC_PREFIX = {
  images: '/media/images/',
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

// Only images go through MEDIA_TYPES. APKs are uploaded per-app via
// uploadApkForApp(), which bypasses this map.
export const MEDIA_TYPES = {
  image: {
    label: 'Image',
    manifestKey: 'images',
    dir: PATHS.images,
    prefix: PUBLIC_PREFIX.images,
    accept: 'image/*',
    deletable: false,
  },
};

export const emptyManifest = () => ({ images: [], apks: [] });

// Apps shown on the site. Each gets a card and a per-app APK slot.
// "id" is the join key into manifest.apks[].app.
export const APPS = [
  {
    id: 'sovereign-tools',
    name: 'Sovereign Tools',
    description:
      'A comprehensive, local-first privacy utility suite for Android. Includes local AES encryption, a secure media vault, offline educational databases, and zero-telemetry barcode scanning.',
    icon: 'Shield',
    badge: 'GPL-3.0 License',
    badgeClass: 'bg-purple',
    border: 'border-purple',
    color: 'text-purple',
  },
  {
    id: 'tools-of-the-trade',
    name: 'Tools of the Trade',
    description:
      'A highly specialized mobile toolkit featuring multi-track media editing, culinary measurement algorithms, and rapid local-device React development environments. Built entirely on mobile.',
    icon: 'Wrench',
    badge: 'Proprietary',
    badgeClass: 'bg-orange',
    border: 'border-orange',
    color: 'text-orange',
  },
  {
    id: 'sovereign-memory',
    name: 'Sovereign Memory',
    description:
      'A dedicated daily routine application architected to assist with structured task tracking, schedule planning, and localized medication logging without cloud syncing.',
    icon: 'Brain',
    badge: 'Offline Utility',
    badgeClass: 'bg-blue',
    border: 'border-blue',
    color: 'text-blue',
    downloadCode: '1212',
  },
  {
    id: 'digital-dd-companion',
    name: 'Digital D&D Companion',
    description:
      'An automated tabletop engine engineered to track 5th Edition combat math, initiative queues, bestiary entries, and dynamic player character sheets entirely offline.',
    icon: 'Gamepad2',
    badge: 'Tabletop Tool',
    badgeClass: 'bg-dark border-gray text-gray',
    border: 'border-gray',
    color: 'text-gray',
  },
  {
    id: 'sovereign-jigsaw',
    name: 'Sovereign Jigsaw',
    description:
      'A custom Android jigsaw puzzle generator compiled via GitHub Actions featuring dynamic piece configuration, adjustable grid layouts, and secure custom offline image uploads.',
    icon: 'Puzzle',
    badge: 'Open-Source',
    badgeClass: 'bg-purple',
    border: 'border-purple',
    color: 'text-purple',
  },
];