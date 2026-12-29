import { useRef, useState } from 'react';
import {
  Upload as UploadIcon,
  Check,
  AlertTriangle,
  RefreshCw,
} from 'lucide-react';
import { LIMITS, MEDIA_TYPES } from '../data/site';
import { checkToken, getToken, uploadSingleFile } from '../lib/github';

function formatBytes(bytes) {
  if (!bytes) return '0 B';
  const k = 1024;
  const sizes = ['B', 'KB', 'MB', 'GB'];
  const i = Math.min(
    sizes.length - 1,
    Math.floor(Math.log(bytes) / Math.log(k)),
  );
  return `${(bytes / Math.pow(k, i)).toFixed(1)} ${sizes[i]}`;
}

function validateFile(file, type) {
  const name = file.name.toLowerCase();
  if (type === 'image') {
    const ok =
      file.type.startsWith('image/') ||
      /\.(jpg|jpeg|png|gif|webp|avif|svg|bmp)$/.test(name);
    if (!ok) throw new Error(`Not an image: ${file.type || name}`);
  } else if (type === 'video') {
    const ok =
      file.type.startsWith('video/') ||
      /\.(mp4|webm|mov|m4v|ogv)$/.test(name);
    if (!ok) throw new Error(`Not a video: ${file.type || name}`);
  } else if (type === 'apk') {
    if (!name.endsWith('.apk')) throw new Error(`Not an APK: ${name}`);
  }
  if (file.size > LIMITS.hardMaxBytes) {
    throw new Error(
      `Too large (${formatBytes(file.size)}). Max ${formatBytes(LIMITS.hardMaxBytes)}.`,
    );
  }
}

const STEP_LABEL = {
  encoding: 'Encoding…',
  'reading-manifest': 'Reading manifest…',
  uploading: 'Uploading to GitHub…',
  done: 'Done',
};

export default function Uploader({ onManifestChange }) {
  const [type, setType] = useState('image');
  const [files, setFiles] = useState([]);
  const [statuses, setStatuses] = useState({});
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(null);
  const inputRef = useRef(null);

  const hasToken = Boolean(getToken());
  const typeMeta = MEDIA_TYPES[type];

  const handleFileSelect = (e) => {
    const list = Array.from(e.target.files || []);
    setFiles(list);
    setStatuses({});
    setError(null);
    e.target.value = '';
  };

  const reset = () => {
    setFiles([]);
    setStatuses({});
    setError(null);
    if (inputRef.current) inputRef.current.value = '';
  };

  const handleTypeChange = (next) => {
    if (busy) return;
    setType(next);
    reset();
  };

  const handleUpload = async () => {
    if (files.length === 0) return;

    const token = getToken();
    if (!token) {
      setError('No GitHub token set. Open Site Controls below and save one.');
      return;
    }

    setBusy(true);
    setError(null);

    try {
      await checkToken(token);
    } catch (err) {
      setBusy(false);
      setError(`Token rejected by GitHub: ${err.message}`);
      return;
    }

    for (const file of files) {
      try {
        validateFile(file, type);

        const { manifest } = await uploadSingleFile({
          file,
          type,
          token,
          onStep: (step) => {
            setStatuses((prev) => ({
              ...prev,
              [file.name]: { state: step },
            }));
          },
        });

        setStatuses((prev) => ({
          ...prev,
          [file.name]: { state: 'done' },
        }));
        onManifestChange(manifest);
      } catch (err) {
        setStatuses((prev) => ({
          ...prev,
          [file.name]: { state: 'error', error: err.message },
        }));
      }
    }

    setBusy(false);
  };

  const oversized = files.some((f) => f.size > LIMITS.warnBytes);

  return (
    <section className="project-card border-blue">
      <div className="flex-between">
        <h4 className="project-name">
          <UploadIcon size={20} className="text-blue mr-2" /> Upload Files
        </h4>
        <span className="badge bg-blue">
          {typeMeta.label}
        </span>
      </div>

      <p className="project-desc">
        Each file becomes one commit: the new blob and an updated{' '}
        <code>manifest.json</code> land together. Images and videos cannot be deleted
        through this UI; APKs can.
      </p>

      {!hasToken && (
        <p className="error-msg mt-2">
          <AlertTriangle size={14} className="mr-2" />
          No token set.&nbsp;
          <a href="#token-panel" className="link">
            Open Site Controls
          </a>
        </p>
      )}

      <div className="upload-type-row mt-2">
        {['image', 'video', 'apk'].map((key) => (
          <button
            key={key}
            type="button"
            className={
              type === key
                ? 'btn bg-blue'
                : 'btn bg-dark border-gray text-gray'
            }
            onClick={() => handleTypeChange(key)}
            disabled={busy}
          >
            {MEDIA_TYPES[key].label}
          </button>
        ))}
      </div>

      <label className="upload-drop mt-2">
        <input
          ref={inputRef}
          type="file"
          accept={typeMeta.accept}
          multiple
          onChange={handleFileSelect}
          disabled={busy}
          className="upload-input"
        />
        <span className="upload-label">
          {files.length === 0
            ? `Choose ${typeMeta.label.toLowerCase()}(s)`
            : `${files.length} file${files.length > 1 ? 's' : ''} selected`}
        </span>
      </label>

      {files.length > 0 && (
        <ul className="upload-list mt-2">
          {files.map((file) => {
            const st = statuses[file.name] || {};
            return (
              <li key={`${file.name}-${file.size}`} className="upload-item">
                <span className="upload-item-name" title={file.name}>
                  {file.name}
                </span>
                <span className="upload-item-meta">{formatBytes(file.size)}</span>
                <span className="upload-item-status">
                  {st.state === 'done' ? (
                    <Check size={16} className="text-green" />
                  ) : st.state === 'error' ? (
                    <span className="text-orange" title={st.error}>
                      <AlertTriangle size={16} />
                    </span>
                  ) : (
                    STEP_LABEL[st.state] || ''
                  )}
                </span>
              </li>
            );
          })}
        </ul>
      )}

      {error && (
        <p className="error-msg mt-2">
          <AlertTriangle size={14} className="mr-2" /> {error}
        </p>
      )}

      {oversized && (
        <p className="hint mt-2">
          <AlertTriangle size={12} className="mr-1" /> Some files exceed 50 MB.
          GitHub warns above that; compress videos (H.264 MP4, 720p) first.
        </p>
      )}

      <div className="upload-actions mt-2">
        <button
          type="button"
          className="btn bg-blue"
          onClick={handleUpload}
          disabled={busy || files.length === 0}
        >
          {busy ? (
            <>
              <RefreshCw size={16} className="mr-2 spin" /> Uploading…
            </>
          ) : (
            <>
              <UploadIcon size={16} className="mr-2" /> Upload
              {files.length ? ` ${files.length}` : ''}
            </>
          )}
        </button>
        <button
          type="button"
          className="btn bg-dark border-gray text-gray"
          onClick={reset}
          disabled={busy || files.length === 0}
        >
          Clear
        </button>
      </div>
    </section>
  );
}