import {
  API,
  MANIFEST_URL,
  MEDIA_TYPES,
  PATHS,
  SITE,
  TOKEN_KEY,
} from '../data/site';

const API_VERSION = '2022-11-28';

export function getToken() {
  try {
    return localStorage.getItem(TOKEN_KEY) || '';
  } catch {
    return '';
  }
}

async function gh(url, { token, method = 'GET', body } = {}) {
  const res = await fetch(url, {
    method,
    headers: {
      Accept: 'application/vnd.github+json',
      Authorization: `Bearer ${token}`,
      'X-GitHub-Api-Version': API_VERSION,
      ...(body !== undefined ? { 'Content-Type': 'application/json' } : {}),
    },
    body: body !== undefined ? JSON.stringify(body) : undefined,
  });

  if (res.status === 204) return null;

  const text = await res.text();
  let data = null;
  if (text) {
    try {
      data = JSON.parse(text);
    } catch {
      data = text;
    }
  }

  if (!res.ok) {
    const msg =
      (data && typeof data === 'object' && data.message) ||
      (typeof data === 'string' && data) ||
      `HTTP ${res.status}`;
    const err = new Error(msg);
    err.status = res.status;
    err.data = data;
    throw err;
  }

  return data;
}

export async function checkToken(token) {
  if (!token) throw new Error('Token is empty');
  return gh(API.repo, { token });
}

async function getHead(token) {
  const ref = await gh(API.git(`ref/heads/${SITE.branch}`), { token });
  return ref.object.sha;
}

async function getBaseTree(commitSha, token) {
  const commit = await gh(API.git(`commits/${commitSha}`), { token });
  return commit.tree.sha;
}

async function createBlob(base64Content, token) {
  const data = await gh(API.git('blobs'), {
    token,
    method: 'POST',
    body: { content: base64Content, encoding: 'base64' },
  });
  return data.sha;
}

async function createTree(baseTreeSha, entries, token) {
  const data = await gh(API.git('trees'), {
    token,
    method: 'POST',
    body: {
      base_tree: baseTreeSha,
      tree: entries.map((e) => ({
        path: e.path,
        mode: '100644',
        type: 'blob',
        sha: e.sha,
      })),
    },
  });
  return data.sha;
}

async function createCommitObj(message, treeSha, parentSha, token) {
  const data = await gh(API.git('commits'), {
    token,
    method: 'POST',
    body: { message, tree: treeSha, parents: [parentSha] },
  });
  return data.sha;
}

async function updateBranch(commitSha, token) {
  await gh(API.git(`refs/heads/${SITE.branch}`), {
    token,
    method: 'PATCH',
    body: { sha: commitSha, force: false },
  });
}

export async function commitChanges({ files = [], deletions = [], message }, token) {
  const MAX_ATTEMPTS = 3;
  let lastError;

  for (let attempt = 0; attempt < MAX_ATTEMPTS; attempt++) {
    try {
      const headSha = await getHead(token);
      const baseTreeSha = await getBaseTree(headSha, token);

      const entries = [];
      for (const file of files) {
        const blobSha = await createBlob(file.base64, token);
        entries.push({ path: file.path, sha: blobSha });
      }
      for (const path of deletions) {
        entries.push({ path, sha: null });
      }

      if (entries.length === 0) {
        throw new Error('No file changes to commit');
      }

      const treeSha = await createTree(baseTreeSha, entries, token);
      const commitSha = await createCommitObj(message, treeSha, headSha, token);
      await updateBranch(commitSha, token);
      return commitSha;
    } catch (err) {
      lastError = err;
      if (err && (err.status === 422 || err.status === 409)) {
        continue;
      }
      throw err;
    }
  }

  throw lastError || new Error('Commit failed after retries');
}

export function decodeBase64(b64) {
  const binary = atob(b64);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) bytes[i] = binary.charCodeAt(i);
  return new TextDecoder().decode(bytes);
}

export function encodeBase64(text) {
  const bytes = new TextEncoder().encode(text);
  let binary = '';
  for (let i = 0; i < bytes.length; i++) binary += String.fromCharCode(bytes[i]);
  return btoa(binary);
}

export function fileToBase64(file) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      const result = reader.result;
      const comma = typeof result === 'string' ? result.indexOf(',') : -1;
      if (comma === -1) {
        reject(new Error('Unexpected FileReader result'));
        return;
      }
      resolve(result.slice(comma + 1));
    };
    reader.onerror = () => reject(reader.error || new Error('File read failed'));
    reader.readAsDataURL(file);
  });
}

export function sanitizeName(name) {
  return String(name)
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/\s+/g, '-')
    .replace(/[^a-z0-9._-]/g, '')
    .replace(/-+/g, '-')
    .replace(/^[-.]+|[-.]+$/g, '');
}

export function uniqueFileName(originalName) {
  const dot = originalName.lastIndexOf('.');
  const base = dot > 0 ? originalName.slice(0, dot) : originalName;
  const ext = dot > 0 ? originalName.slice(dot + 1).toLowerCase() : '';
  const stamp =
    Date.now().toString(36) + '-' + Math.random().toString(36).slice(2, 6);
  const slug = sanitizeName(base) || 'file';
  return ext ? `${slug}-${stamp}.${ext}` : `${slug}-${stamp}`;
}

export async function readManifest(token) {
  try {
    const data = await gh(
      `${API.contents(PATHS.manifest)}?ref=${encodeURIComponent(SITE.branch)}`,
      { token },
    );
    const content = decodeBase64(String(data.content || '').replace(/\s/g, ''));
    const parsed = JSON.parse(content);
    return {
      images: Array.isArray(parsed.images) ? parsed.images : [],
      apks: Array.isArray(parsed.apks) ? parsed.apks : [],
    };
  } catch (err) {
    if (err && err.status === 404) {
      return { images: [], apks: [] };
    }
    throw err;
  }
}

export async function fetchPublicManifest() {
  const res = await fetch(`${MANIFEST_URL}?t=${Date.now()}`, {
    cache: 'no-store',
  });
  if (!res.ok) throw new Error(`Manifest fetch failed: ${res.status}`);
  const data = await res.json();
  return {
    images: Array.isArray(data.images) ? data.images : [],
    apks: Array.isArray(data.apks) ? data.apks : [],
  };
}

export async function uploadSingleFile({ file, type, token, onStep }) {
  const meta = MEDIA_TYPES[type];
  if (!meta) throw new Error(`Unknown upload type: ${type}`);

  onStep?.('encoding');
  const base64 = await fileToBase64(file);

  onStep?.('reading-manifest');
  const current = await readManifest(token);

  const slug = uniqueFileName(file.name);
  const repoPath = `${meta.dir}/${slug}`;
  const entry = {
    id: `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
    file: slug,
    title: file.name.replace(/\.[^.]+$/, ''),
    size: file.size,
    addedAt: new Date().toISOString(),
  };

  const manifestKey = meta.manifestKey;
  const nextManifest = {
    ...current,
    [manifestKey]: [...(current[manifestKey] || []), entry],
  };

  onStep?.('uploading');
  const manifestBase64 = encodeBase64(
    JSON.stringify(nextManifest, null, 2) + '\n',
  );

  await commitChanges(
    {
      files: [
        { path: repoPath, base64 },
        { path: PATHS.manifest, base64: manifestBase64 },
      ],
      message: `Upload ${type}: ${slug}`,
    },
    token,
  );

  onStep?.('done');
  return { entry, manifest: nextManifest };
}

export async function uploadApkForApp({ appId, file, token, onStep }) {
  if (!appId) throw new Error('Missing appId');
  if (!file) throw new Error('Missing file');

  onStep?.('encoding');
  const base64 = await fileToBase64(file);

  onStep?.('reading-manifest');
  const current = await readManifest(token);

  const existing = (current.apks || []).find((a) => a.app === appId);

  const slug = uniqueFileName(file.name);
  const repoPath = `${PATHS.apks}/${slug}`;

  const entry = {
    id: `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
    app: appId,
    file: slug,
    title: file.name.replace(/\.[^.]+$/, ''),
    size: file.size,
    addedAt: new Date().toISOString(),
  };

  // One APK per app: drop any prior entry for this app, add the new one.
  const nextApks = (current.apks || []).filter((a) => a.app !== appId);
  nextApks.push(entry);
  const nextManifest = { ...current, apks: nextApks };

  onStep?.('uploading');
  const manifestBase64 = encodeBase64(
    JSON.stringify(nextManifest, null, 2) + '\n',
  );

  const deletions = existing ? [`${PATHS.apks}/${existing.file}`] : [];

  await commitChanges(
    {
      files: [
        { path: repoPath, base64 },
        { path: PATHS.manifest, base64: manifestBase64 },
      ],
      deletions,
      message: `Upload APK for ${appId}: ${slug}`,
    },
    token,
  );

  onStep?.('done');
  return { entry, manifest: nextManifest };
}

export async function deleteApk(entry, token, onStep) {
  if (!entry || !entry.file) throw new Error('Invalid APK entry');

  onStep?.('reading-manifest');
  const current = await readManifest(token);

  const nextManifest = {
    ...current,
    apks: (current.apks || []).filter((a) => a.file !== entry.file),
  };

  onStep?.('uploading');
  const manifestBase64 = encodeBase64(
    JSON.stringify(nextManifest, null, 2) + '\n',
  );

  await commitChanges(
    {
      files: [{ path: PATHS.manifest, base64: manifestBase64 }],
      deletions: [`${PATHS.apks}/${entry.file}`],
      message: `Delete APK: ${entry.file}`,
    },
    token,
  );

  onStep?.('done');
  return nextManifest;
}