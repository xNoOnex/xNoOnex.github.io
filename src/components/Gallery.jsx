import { useEffect, useState } from 'react';
import { Image as ImageIcon, Video as VideoIcon } from 'lucide-react';
import { PUBLIC_PREFIX } from '../data/site';
import EmptyState from './EmptyState';

export default function Gallery({ manifest, loading }) {
  const images = manifest?.images || [];
  const videos = manifest?.videos || [];
  const [lightbox, setLightbox] = useState(null);

  useEffect(() => {
    if (lightbox === null) return undefined;

    const onKey = (e) => {
      if (e.key === 'Escape') {
        setLightbox(null);
      } else if (e.key === 'ArrowRight') {
        setLightbox((i) =>
          images.length ? (i + 1) % images.length : null,
        );
      } else if (e.key === 'ArrowLeft') {
        setLightbox((i) =>
          images.length ? (i - 1 + images.length) % images.length : null,
        );
      }
    };

    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [lightbox, images.length]);

  if (loading) {
    return (
      <>
        <h3 className="section-heading mt-4">
          <ImageIcon size={14} className="mr-2" /> Images
        </h3>
        <div className="empty-state">Loading manifest…</div>
      </>
    );
  }

  return (
    <>
      <h3 className="section-heading mt-4">
        <ImageIcon size={14} className="mr-2" /> Images ({images.length})
      </h3>

      {images.length === 0 ? (
        <EmptyState
          message="No images uploaded yet."
          hint="Use the Upload Files panel above, or push from a terminal with scripts/push-media.sh."
        />
      ) : (
        <div className="media-grid">
          {images.map((img, idx) => (
            <button
              key={img.id || img.file}
              type="button"
              className="media-tile"
              onClick={() => setLightbox(idx)}
              title={img.title || img.file}
            >
              <img
                src={PUBLIC_PREFIX.images + img.file}
                alt={img.title || img.file}
                loading="lazy"
              />
            </button>
          ))}
        </div>
      )}

      <h3 className="section-heading mt-4">
        <VideoIcon size={14} className="mr-2" /> Videos ({videos.length})
      </h3>

      {videos.length === 0 ? (
        <EmptyState
          message="No videos uploaded yet."
          hint="Keep videos under 50 MB — H.264 MP4 at 720p. Larger files are better pushed from a terminal."
        />
      ) : (
        <div className="video-list">
          {videos.map((vid) => (
            <div key={vid.id || vid.file} className="video-card">
              <video
                src={PUBLIC_PREFIX.videos + vid.file}
                controls
                preload="metadata"
                playsInline
              />
              <p className="video-title">{vid.title || vid.file}</p>
            </div>
          ))}
        </div>
      )}

      {lightbox !== null && images[lightbox] && (
        <div
          className="lightbox"
          role="dialog"
          aria-modal="true"
          aria-label={images[lightbox].title || 'Image preview'}
          onClick={() => setLightbox(null)}
        >
          <button
            type="button"
            className="lightbox-close"
            aria-label="Close preview"
            onClick={(e) => {
              e.stopPropagation();
              setLightbox(null);
            }}
          >
            ×
          </button>

          {images.length > 1 && (
            <button
              type="button"
              className="lightbox-nav prev"
              aria-label="Previous image"
              onClick={(e) => {
                e.stopPropagation();
                setLightbox((i) => (i - 1 + images.length) % images.length);
              }}
            >
              ‹
            </button>
          )}

          <img
            className="lightbox-img"
            src={PUBLIC_PREFIX.images + images[lightbox].file}
            alt={images[lightbox].title || images[lightbox].file}
            onClick={(e) => e.stopPropagation()}
          />

          {images.length > 1 && (
            <button
              type="button"
              className="lightbox-nav next"
              aria-label="Next image"
              onClick={(e) => {
                e.stopPropagation();
                setLightbox((i) => (i + 1) % images.length);
              }}
            >
              ›
            </button>
          )}
        </div>
      )}
    </>
  );
}