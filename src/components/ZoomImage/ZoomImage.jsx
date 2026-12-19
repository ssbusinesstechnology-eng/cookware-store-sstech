import { useEffect, useRef, useState } from 'react';
import { X, ZoomIn } from 'lucide-react';
import './ZoomImage.css';

// Product photo with hover-zoom on desktop and a full-screen view on tap.
export function ZoomImage({ src, alt, onError, priority = false }) {
  const [open, setOpen] = useState(false);
  const frame = useRef(null);

  useEffect(() => {
    if (!open) return undefined;
    const onKey = (e) => { if (e.key === 'Escape') setOpen(false); };
    document.addEventListener('keydown', onKey);
    const prev = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => { document.removeEventListener('keydown', onKey); document.body.style.overflow = prev; };
  }, [open]);

  const move = (e) => {
    const el = frame.current;
    if (!el) return;
    const r = el.getBoundingClientRect();
    el.style.setProperty('--zx', `${((e.clientX - r.left) / r.width) * 100}%`);
    el.style.setProperty('--zy', `${((e.clientY - r.top) / r.height) * 100}%`);
  };

  return (
    <>
      <button
        type="button"
        ref={frame}
        className="zoom-frame"
        onMouseMove={move}
        onClick={() => setOpen(true)}
        aria-label={`Enlarge photo: ${alt}`}
      >
        <img src={src} alt={alt} onError={onError} decoding="async" fetchpriority={priority ? 'high' : undefined} />
        <span className="zoom-hint" aria-hidden="true"><ZoomIn size={16} /></span>
      </button>
      {open && (
        <div className="lightbox" role="dialog" aria-modal="true" aria-label={alt} onClick={() => setOpen(false)}>
          <button type="button" className="lightbox-close" aria-label="Close photo" onClick={() => setOpen(false)}><X size={22} /></button>
          <img src={src} alt={alt} onClick={(e) => e.stopPropagation()} />
        </div>
      )}
    </>
  );
}
