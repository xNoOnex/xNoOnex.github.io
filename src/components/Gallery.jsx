import { useEffect, useState } from 'react';
import { PUBLIC_PREFIX } from '../data/site';
import EmptyState from './EmptyState';

export default function Gallery({ images = [], loading }) {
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
    return <div className="empty-state">Loading manifest…</div>;
  }

  if (images.length === 0) {
    return (
      <EmptyState
        message="No images uploaded yet."
        hint="Use the Upload Images panel above, or push from a terminal with scripts/push-media.sh."
      />
    );
  }

  return (
    <>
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