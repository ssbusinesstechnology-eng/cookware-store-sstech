import { ChevronLeft, ChevronRight } from 'lucide-react';

export function ImageGallery({ images, selected, onSelect }) {
  const next = () => onSelect((selected + 1) % images.length);
  const prev = () => onSelect((selected - 1 + images.length) % images.length);
  const fallback = (e) => { e.target.src = '/placeholders/image-placeholder.svg'; };

  return (
    <div className="gallery">
      <div className="gallery-main">
        <img src={images[selected]} alt={`Product photo ${selected + 1} of ${images.length}`} onError={fallback} />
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
              <img src={img} alt="" onError={fallback} />
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
