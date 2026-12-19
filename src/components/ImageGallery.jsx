import { useRef } from 'react';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { ZoomImage } from './ZoomImage/ZoomImage';

export function ImageGallery({ images, selected, onSelect }) {
  const next = () => onSelect((selected + 1) % images.length);
  const prev = () => onSelect((selected - 1 + images.length) % images.length);
  const fallback = (e) => { e.target.src = '/placeholders/image-placeholder.svg'; };
  const startX = useRef(null);

  // Swipe left or right on a phone to change photo.
  const onTouchStart = (e) => { startX.current = e.touches[0].clientX; };
  const onTouchEnd = (e) => {
    if (startX.current === null || images.length < 2) return;
    const dx = e.changedTouches[0].clientX - startX.current;
    startX.current = null;
    if (Math.abs(dx) > 40) (dx < 0 ? next : prev)();
  };

  return (
    <div className="gallery">
      <div className="gallery-main" onTouchStart={onTouchStart} onTouchEnd={onTouchEnd}>
        <ZoomImage
          src={images[selected]}
          alt={`Product photo ${selected + 1} of ${images.length}`}
          onError={fallback}
          priority
        />
        {images.length > 1 && (
          <>
            <button type="button" className="gallery-arrow gallery-prev" onClick={prev} aria-label="Previous photo">
              <ChevronLeft size={20} />
            </button>
            <button type="button" className="gallery-arrow gallery-next" onClick={next} aria-label="Next photo">
              <ChevronRight size={20} />
            </button>
          </>
        )}
      </div>

      {images.length > 1 && (
        <div className="gallery-thumbs">
          {images.map((img, idx) => (
            <button
              key={idx}
              type="button"
              className={`gallery-thumb ${selected === idx ? 'is-selected' : ''}`}
              onClick={() => onSelect(idx)}
              aria-label={`Show photo ${idx + 1}`}
            >
              <img src={img} alt="" loading="lazy" decoding="async" onError={fallback} />
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
