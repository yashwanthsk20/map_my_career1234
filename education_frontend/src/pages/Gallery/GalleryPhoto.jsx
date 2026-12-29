import React, { useEffect, useState } from 'react';
import { Link, useLocation, useNavigate, useParams } from 'react-router-dom';
import api, { getImageUrl } from '../../api/api.js';
import OutlineIcon from '../../components/icons/OutlineIcon.jsx';
import './Gallery.css';

export default function GalleryPhoto() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { state } = useLocation();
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

  // Return to the gallery without adding this photo to history again
  const backToGallery = () =>
    state?.fromGallery ? navigate(-1) : navigate('/gallery', { replace: true });

  // keyboard arrows move between photos (replace, so Back never steps through photos)
  useEffect(() => {
    const onKey = (e) => {
      if (e.key === 'ArrowLeft' && prev) navigate(`/gallery/${prev._id}`, { replace: true, state });
      if (e.key === 'ArrowRight' && next) navigate(`/gallery/${next._id}`, { replace: true, state });
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [prev, next, navigate, state]);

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
          <p className="mmc-gal-empty">
            <Link to="/gallery" replace className="mmc-gal-more">See all photos</Link>
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="mmc-gal-page">
      <div className="container">
        <button type="button" className="mmc-gal-back" onClick={backToGallery}>
          <OutlineIcon name="arrow" size={14} className="mmc-gal-back-icon" /> Back to gallery
        </button>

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
                <Link to={`/gallery/${prev._id}`} replace state={state} className="mmc-gal-navbtn">
                  <OutlineIcon name="arrow" size={14} className="mmc-gal-back-icon" /> Previous
                </Link>
              ) : <span className="mmc-gal-navbtn is-disabled">Previous</span>}
              {next ? (
                <Link to={`/gallery/${next._id}`} replace state={state} className="mmc-gal-navbtn">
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