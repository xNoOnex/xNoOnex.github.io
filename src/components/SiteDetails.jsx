import { useState } from 'react';
import { Info, Copy, Check, ExternalLink } from 'lucide-react';
import { PATHS, SITE, SITE_SLUG } from '../data/site';

const ITEMS = [
  { label: 'Repository', value: SITE_SLUG },
  { label: 'Branch', value: SITE.branch },
  { label: 'Images folder', value: PATHS.images },
  { label: 'Videos folder', value: PATHS.videos },
  { label: 'APK folder', value: PATHS.apks },
  { label: 'Manifest', value: PATHS.manifest },
  { label: 'Images URL', value: `${SITE.liveUrl}/media/images/` },
  { label: 'Videos URL', value: `${SITE.liveUrl}/media/videos/` },
  { label: 'APK URL', value: `${SITE.liveUrl}/downloads/apks/` },
];

export default function SiteDetails() {
  const [copied, setCopied] = useState(null);

  const copy = async (value, key) => {
    try {
      if (navigator.clipboard && navigator.clipboard.writeText) {
        await navigator.clipboard.writeText(value);
      } else {
        const ta = document.createElement('textarea');
        ta.value = value;
        ta.style.position = 'fixed';
        ta.style.opacity = '0';
        document.body.appendChild(ta);
        ta.select();
        document.execCommand('copy');
        document.body.removeChild(ta);
      }
      setCopied(key);
      setTimeout(() => setCopied(null), 1500);
    } catch {
      setCopied('error');
      setTimeout(() => setCopied(null), 1500);
    }
  };

  return (
    <section className="project-card border-gray mt-3">
      <div className="flex-between">
        <h4 className="project-name">
          <Info size={20} className="text-gray mr-2" /> Site Details
        </h4>
      </div>

      <p className="project-desc">
        Push files from any device: commit the file into the folder, append an entry to{' '}
        <code>manifest.json</code>, push to <code>{SITE.branch}</code>. The site picks it up
        after the next deploy.
      </p>

      <div className="details-list mt-2">
        {ITEMS.map((item) => (
          <div key={item.label} className="details-row">
            <span className="details-label">{item.label}</span>
            <code className="details-value">{item.value}</code>
            <button
              type="button"
              className="btn bg-dark border-gray text-gray"
              onClick={() => copy(item.value, item.label)}
              aria-label={`Copy ${item.label}`}
            >
              {copied === item.label ? <Check size={14} /> : <Copy size={14} />}
            </button>
          </div>
        ))}
      </div>

      <a
        className="btn bg-dark border-gray text-gray mt-2 flex-center"
        href={`https://github.com/${SITE_SLUG}/tree/${SITE.branch}${''}`}
        target="_blank"
        rel="noreferrer"
      >
        Open Repository <ExternalLink size={14} className="ml-1" />
      </a>

      <p className="hint mt-2">
        Images and videos are append-only. Never delete from{' '}
        <code>{PATHS.images}</code> or <code>{PATHS.videos}</code> once pushed — CI guards
        them by restoring any missing file.
      </p>
    </section>
  );
}