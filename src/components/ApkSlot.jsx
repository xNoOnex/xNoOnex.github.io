import { useRef, useState } from 'react';
import {
  Download,
  Upload,
  Trash2,
  RefreshCw,
  AlertTriangle,
  Lock,
} from 'lucide-react';
import { PUBLIC_PREFIX } from '../data/site';
import { deleteApk, getToken, uploadApkForApp } from '../lib/github';
import { isUnlocked, markUnlocked } from '../lib/unlock';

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

export default function ApkSlot({
  appId,
  appName,
  manifest,
  admin,
  downloadCode,
  onManifestChange,
}) {
  const [busy, setBusy] = useState(false);
  const [status, setStatus] = useState(null);
  const [error, setError] = useState(null);
  const inputRef = useRef(null);

  const requiresCode = Boolean(downloadCode);
  const [unlocked, setUnlocked] = useState(
    () => !requiresCode || isUnlocked(appId),
  );
  const [promptOpen, setPromptOpen] = useState(false);
  const [codeInput, setCodeInput] = useState('');
  const [codeError, setCodeError] = useState(null);

  const apk = (manifest?.apks || []).find((a) => a.app === appId) || null;

  const handleUnlock = () => {
    if (codeInput.trim() === String(downloadCode).trim()) {
      markUnlocked(appId);
      setUnlocked(true);
      setPromptOpen(false);
      setCodeInput('');
      setCodeError(null);
    } else {
      setCodeError('Wrong code.');
    }
  };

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

  // Who sees the real download link:
  //   - no code required, OR
  //   - admin mode, OR
  //   - this browser already unlocked the app.
  const showDownload = !requiresCode || admin || unlocked;
  const needGate = requiresCode && !admin && !unlocked;

  return (
    <div className="apk-slot">
      {apk && (
        <>
          {showDownload ? (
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
          ) : needGate && promptOpen ? (
            <div className="apk-gate">
              <input
                type="password"
                className="input apk-gate-input"
                value={codeInput}
                onChange={(e) => {
                  setCodeInput(e.target.value);
                  setCodeError(null);
                }}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') handleUnlock();
                }}
                placeholder="Code"
                inputMode="numeric"
                autoComplete="off"
                spellCheck={false}
                aria-label={`Download code for ${appName}`}
              />
              <button
                type="button"
                className="btn bg-dark border-green text-green"
                onClick={handleUnlock}
              >
                Unlock
              </button>
              {codeError && (
                <span className="apk-slot-error">
                  <AlertTriangle size={12} className="mr-1" /> {codeError}
                </span>
              )}
            </div>
          ) : (
            <button
              type="button"
              className="btn bg-dark border-green text-green"
              onClick={() => setPromptOpen(true)}
            >
              <Lock size={14} className="mr-2" /> Unlock Download
            </button>
          )}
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