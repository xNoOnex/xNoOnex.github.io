import { useRef, useState } from 'react';
import {
  Download,
  Upload,
  Trash2,
  RefreshCw,
  AlertTriangle,
} from 'lucide-react';
import { PUBLIC_PREFIX } from '../data/site';
import { deleteApk, getToken, uploadApkForApp } from '../lib/github';

function formatBytes(bytes) {
  if (!bytes) return '';
  const k = 1024;
  const sizes = ['B', 'KB', 'MB', 'GB'];
  const i = Math.min(sizes.length - 1, Math.floor(Math.log(bytes) / Math.log(k)));
  return `${(bytes / Math.pow(k, i)).toFixed(1)} ${sizes[i]}`;
}

const STEP_LABEL = {
  encoding: 'Encoding…',
  'reading-manifest': 'Reading manifest…',
  uploading: 'Uploading to GitHub…',
  done: 'Done',
};

// Accept attribute is deliberately wide: Android's file manager sometimes
// reports .apk as application/octet-stream, and some report the package
// MIME type. Cover all three.
const APK_ACCEPT =
  '.apk,application/vnd.android.package-archive,application/octet-stream';

export default function ApkSlot({ appId, appName, manifest, admin, onManifestChange }) {
  const [busy, setBusy] = useState(false);
  const [status, setStatus] = useState(null);
  const [error, setError] = useState(null);
  const inputRef = useRef(null);

  const apk = (manifest?.apks || []).find((a) => a.app === appId) || null;

  const handleUpload = async (e) => {
    const file = e.target.files?.[0];
    if (inputRef.current) inputRef.current.value = '';
    if (!file) return;

    if (!file.name.toLowerCase().endsWith('.apk')) {
      setError(`Not an APK: ${file.name}`);
      return;
    }

    const token = getToken();
    if (!token) {
      setError('No GitHub token set. Open Site Controls below.');
      return;
    }

    setBusy(true);
    setError(null);
    setStatus('Encoding…');

    try {
      const { manifest: next } = await uploadApkForApp({
        appId,
        file,
        token,
        onStep: (step) => setStatus(STEP_LABEL[step] || step),
      });
      onManifestChange(next);
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
      setStatus(null);
    }
  };

  const handleDelete = async () => {
    if (!apk) return;
    const ok = window.confirm(
      `Delete APK for "${appName}"?\n\nThe file will be removed from the repo. This cannot be undone from the site.`,
    );
    if (!ok) return;

    const token = getToken();
    if (!token) {
      setError('No GitHub token set. Open Site Controls below.');
      return;
    }

    setBusy(true);
    setError(null);

    try {
      const next = await deleteApk(apk, token);
      onManifestChange(next);
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  };

  // Public viewer with no APK: nothing to show.
  if (!apk && !admin) return null;

  return (
    <div className="apk-slot">
      {apk && (
        <>
          <a
            href={PUBLIC_PREFIX.apks + apk.file}
            download={apk.file}
            className="btn bg-dark border-green text-green"
          >
            <Download size={14} className="mr-2" /> Download APK
          </a>
          {apk.size ? (
            <span className="apk-slot-meta">{formatBytes(apk.size)}</span>
          ) : null}
        </>
      )}

      {admin && (
        <>
          <label
            className={`btn bg-dark border-green text-green apk-slot-upload${
              busy ? ' is-busy' : ''
            }`}
          >
            <input
              ref={inputRef}
              type="file"
              accept={APK_ACCEPT}
              onChange={handleUpload}
              disabled={busy}
              className="apk-slot-input"
            />
            {busy ? (
              <RefreshCw size={14} className="mr-2 spin" />
            ) : apk ? (
              <RefreshCw size={14} className="mr-2" />
            ) : (
              <Upload size={14} className="mr-2" />
            )}
            {busy ? status || 'Uploading…' : apk ? 'Replace' : 'Upload APK'}
          </label>

          {apk && (
            <button
              type="button"
              className="btn bg-dark border-orange text-orange"
              onClick={handleDelete}
              disabled={busy}
              aria-label={`Delete APK for ${appName}`}
            >
              <Trash2 size={14} />
            </button>
          )}
        </>
      )}

      {error && (
        <span className="apk-slot-error">
          <AlertTriangle size={12} className="mr-1" /> {error}
        </span>
      )}
    </div>
  );
}