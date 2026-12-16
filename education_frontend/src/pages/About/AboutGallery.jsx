import React, { useEffect, useState } from 'react';
import api, { getImageUrl } from '../../api/api.js';
import MotionReveal from '../../motion/MotionReveal.jsx';
import AnimatedText from '../../motion/AnimatedText.jsx';

export default function AboutGallery() {
  const [images, setImages] = useState([]);
  const [open, setOpen] = useState(null);

  useEffect(() => {
    api.get('/gallery').then((res) => setImages(res.data.images || [])).catch(() => {});
  }, []);

  if (!images.length) return null;

  return (
    <section className="mmc-about-gallery" aria-labelledby="mmc-gallery-heading">
      <div className="container">
        <MotionReveal className="mmc-about-gallery-head">
          <p className="mmc-section-eyebrow">Gallery</p>
          <h2 id="mmc-gallery-heading">
            <AnimatedText>Moments from our journey</AnimatedText>
          </h2>
        </MotionReveal>

        <div className="mmc-gallery-grid">
          {images.map((g) => (
            <button key={g._id} type="button" className="mmc-gallery-item" onClick={() => setOpen(g)}>
              <img src={getImageUrl(g.image)} alt={g.title || 'Gallery photo'} loading="lazy" />
              {g.title && <span>{g.title}</span>}
            </button>
          ))}
        </div>
      </div>

      {open && (
        <div className="mmc-gallery-lightbox" onClick={() => setOpen(null)}>
          <figure onClick={(e) => e.stopPropagation()}>
            <img src={getImageUrl(open.image)} alt={open.title || ''} />
            {(open.title || open.caption) && (
              <figcaption><strong>{open.title}</strong> {open.caption}</figcaption>
            )}
          </figure>
          <button type="button" aria-label="Close" onClick={() => setOpen(null)}>×</button>
        </div>
      )}
    </section>
  );
}