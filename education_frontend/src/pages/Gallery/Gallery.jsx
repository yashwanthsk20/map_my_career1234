import React, { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import api, { getImageUrl } from '../../api/api.js';
import OutlineIcon from '../../components/icons/OutlineIcon.jsx';
import './Gallery.css';

export default function Gallery() {
  const [images, setImages] = useState([]);
  const [loading, setLoading] = useState(true);
  const navigate = useNavigate();

  // idx > 0 means there is an earlier page inside this site to go back to
  const goBack = () => (window.history.state?.idx > 0 ? navigate(-1) : navigate('/about'));

  useEffect(() => {
    api.get('/gallery')
      .then((res) => setImages(res.data.images || []))
      .catch(() => {})
      .finally(() => setLoading(false));
  }, []);

  const back = (
    <button type="button" className="mmc-gal-back" onClick={goBack}>
      <OutlineIcon name="arrow" size={14} className="mmc-gal-back-icon" /> Back
    </button>
  );

  return (
    <div className="mmc-gal-page">
      <div className="container">
        {back}
        <header className="mmc-gal-page-head">
          <h1>Scholarships &amp; welcome kits</h1>
          <p>Moments from the students we have supported{images.length ? ` — ${images.length} photos` : ''}.</p>
        </header>

        {loading ? (
          <p className="mmc-gal-empty">Loading photos…</p>
        ) : images.length === 0 ? (
          <p className="mmc-gal-empty">No photos yet. Please check back soon.</p>
        ) : (
          <div className="mmc-gal-grid">
            {images.map((g) => (
              <Link
                key={g._id}
                to={`/gallery/${g._id}`}
                state={{ fromGallery: true }}
                className="mmc-gal-card"
              >
                <span className="mmc-gal-thumb">
                  <img src={getImageUrl(g.image)} alt={g.title || 'Gallery photo'} loading="lazy" />
                </span>
                {g.title && <span className="mmc-gal-name">{g.title}</span>}
              </Link>
            ))}
          </div>
        )}

        <div style={{ textAlign: 'center', marginTop: 32 }}>{back}</div>
      </div>
    </div>
  );
}