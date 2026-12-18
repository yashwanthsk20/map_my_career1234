import React, { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import api, { getImageUrl } from '../../api/api.js';
import OutlineIcon from '../../components/icons/OutlineIcon.jsx';
import './Gallery.css';

export default function GalleryPhoto() {
  const { id } = useParams();
  const navigate = useNavigate();
  const [images, setImages] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api
      .get('/gallery')
      .then((res) => setImages(res.data.images || []))
      .catch(() => {})
      .finally(() => setLoading(false));
  }, []);

  const index = images.findIndex((g) => g._id === id);
  const photo = index >= 0 ? images[index] : null;
  const prev = index > 0 ? images[index - 1] : null;
  const next = index >= 0 && index < images.length - 1 ? images[index + 1] : null;

  // keyboard arrows move between photos
  useEffect(() => {
    const onKey = (e) => {
      if (e.key === 'ArrowLeft' && prev) navigate(`/gallery/${prev._id}`);
      if (e.key === 'ArrowRight' && next) navigate(`/gallery/${next._id}`);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [prev, next, navigate]);

  if (loading) {
    return (
      <div className="mmc-gal-page">
        <div className="container"><p className="mmc-gal-empty">Loading photo…</p></div>
      </div>
    );
  }

  if (!photo) {
    return (
      <div className="mmc-gal-page">
        <div className="container">
          <p className="mmc-gal-empty">We could not find this photo.</p>
          <p className="mmc-gal-empty"><Link to="/gallery" className="mmc-gal-more">See all photos</Link></p>
        </div>
      </div>
    );
  }

  return (
    <div className="mmc-gal-page">
      <div className="container">
        <Link to="/gallery" className="mmc-gal-back">
          <OutlineIcon name="arrow" size={14} className="mmc-gal-back-icon" /> Back to gallery
        </Link>

        <article className="mmc-gal-photo">
          <div className="mmc-gal-photo-frame">
            <img src={getImageUrl(photo.image)} alt={photo.title || 'Gallery photo'} />
          </div>

          <div className="mmc-gal-photo-info">
            <p className="mmc-gal-photo-count">{index + 1} of {images.length}</p>
            <h1>{photo.title || 'Moment from our journey'}</h1>
            {photo.caption && <p className="mmc-gal-photo-caption">{photo.caption}</p>}

            <div className="mmc-gal-photo-nav">
              {prev ? (
                <Link to={`/gallery/${prev._id}`} className="mmc-gal-navbtn">
                  <OutlineIcon name="arrow" size={14} className="mmc-gal-back-icon" /> Previous
                </Link>
              ) : <span className="mmc-gal-navbtn is-disabled">Previous</span>}
              {next ? (
                <Link to={`/gallery/${next._id}`} className="mmc-gal-navbtn">
                  Next <OutlineIcon name="arrow" size={14} />
                </Link>
              ) : <span className="mmc-gal-navbtn is-disabled">Next</span>}
            </div>
          </div>
        </article>
      </div>
    </div>
  );
}