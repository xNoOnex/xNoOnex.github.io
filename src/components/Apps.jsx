import { useState } from 'react';
import { Package, Download, Trash2, RefreshCw } from 'lucide-react';
import { PUBLIC_PREFIX } from '../data/site';
import { deleteApk, getToken } from '../lib/github';
import EmptyState from './EmptyState';

function formatBytes(bytes) {
  if (!bytes) return '';
  const k = 1024;
  const sizes = ['B', 'KB', 'MB', 'GB'];
  const i = Math.min(
    sizes.length - 1,
    Math.floor(Math.log(bytes) / Math.log(k)),
  );
  return `${(bytes / Math.pow(k, i)).toFixed(1)} ${sizes[i]}`;
}

function formatDate(iso) {
  if (!iso) return '';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '';
  return d.toLocaleDateString(undefined, {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
  });
}

export default function Apps({ manifest, loading, onManifestChange }) {
  const [busyFile, setBusyFile] = useState(null);
  const [error, setError] = useState(null);
  const apks = manifest?.apks || [];

  const handleDelete = async (entry) => {
    const ok = window.confirm(
      `Delete "${entry.title || entry.file}"?\n\nThis removes the APK from the repo. It cannot be undone from the site.`,
    );
    if (!ok) return;

    const token = getToken();
    if (!token) {
      setError('No GitHub token set. Open Site Controls below.');
      return;
    }

    setError(null);
    setBusyFile(entry.file);
    try {
      const next = await deleteApk(entry, token);
      onManifestChange(next);
    } catch (err) {
      setError(`Delete failed: ${err.message}`);
    } finally {
      setBusyFile(null);
    }
  };

  if (loading) {
    return (
      <>
        <h3 className="section-heading mt-4">
          <Package size={14} className="mr-2" /> APK Downloads
        </h3>
        <div className="empty-state">Loading manifest…</div>
      </>
    );
  }

  return (
    <>
      <h3 className="section-heading mt-4">
        <Package size={14} className="mr-2" /> APK Downloads ({apks.length})
      </h3>

      {apks.length === 0 ? (
        <EmptyState
          message="No APKs uploaded yet."
          hint="APKs are deletable. Drop a signed release APK here and it appears as a download link."
        />
      ) : (
        <div className="apk-list">
          {apks.map((apk) => {
            const delHref = PUBLIC_PREFIX.apks + apk.file;
            const meta = [formatBytes(apk.size), formatDate(apk.addedAt)]
              .filter(Boolean)
              .join(' · ');
            return (
              <div key={apk.id || apk.file} className="apk-row">
                <div className="apk-info">
                  <div className="apk-title">{apk.title || apk.file}</div>
                  {meta && <div className="apk-meta">{meta}</div>}
                </div>
                <div className="apk-actions">
                  <a
                    href={delHref}
                    download={apk.file}
                    className="btn bg-dark border-green text-green"
                  >
                    <Download size={16} className="mr-2" /> Download
                  </a>
                  <button
                    type="button"
                    className="btn bg-dark border-orange text-orange"
                    onClick={() => handleDelete(apk)}
                    disabled={busyFile === apk.file}
                    aria-label={`Delete ${apk.title || apk.file}`}
                  >
                    {busyFile === apk.file ? (
                      <RefreshCw size={16} className="spin" />
                    ) : (
                      <Trash2 size={16} />
                    )}
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {error && <p className="error-msg mt-2">{error}</p>}
    </>
  );
}