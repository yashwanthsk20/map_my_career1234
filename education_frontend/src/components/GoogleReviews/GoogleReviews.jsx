import React, { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react';
import api from '../../api/api.js';
import './GoogleReviews.css';

// Shown ONLY when live Google reviews are not available (API key not set, Google error, or no reviews yet).
const FALLBACK_REVIEWS = [
  { author: 'Ananya R.', rating: 5, text: 'The counselling team explained every college option clearly and helped me choose the right branch after KCET.' },
  { author: 'Rahul K.', rating: 5, text: 'Very helpful guidance on rank and cutoffs. The predictor saved us a lot of confusion during counselling.' },
  { author: 'Meghana S.', rating: 4, text: 'Friendly and professional support from start to admission. Highly recommended for parents and students.' },
];

const RATE_LABELS = ['', 'Poor', 'Fair', 'Good', 'Great', 'Loved it!'];

function GoogleG({ size = 18 }) {
  return (
    <svg className="mmc-gr-g" width={size} height={size} viewBox="0 0 48 48" aria-hidden="true">
      <path fill="#EA4335" d="M24 9.5c3.54 0 6.71 1.22 9.21 3.6l6.85-6.85C35.9 2.38 30.47 0 24 0 14.62 0 6.51 5.38 2.56 13.22l7.98 6.19C12.43 13.72 17.74 9.5 24 9.5z" />
      <path fill="#4285F4" d="M46.98 24.55c0-1.57-.15-3.09-.38-4.55H24v9.02h12.94c-.58 2.96-2.26 5.48-4.78 7.18l7.73 6c4.51-4.18 7.09-10.36 7.09-17.65z" />
      <path fill="#FBBC05" d="M10.53 28.59c-.48-1.45-.76-2.99-.76-4.59s.27-3.14.76-4.59l-7.98-6.19C.92 16.46 0 20.12 0 24c0 3.88.92 7.54 2.56 10.78l7.97-6.19z" />
      <path fill="#34A853" d="M24 48c6.48 0 11.93-2.13 15.89-5.81l-7.73-6c-2.15 1.45-4.92 2.3-8.16 2.3-6.26 0-11.57-4.22-13.47-9.91l-7.98 6.19C6.51 42.62 14.62 48 24 48z" />
    </svg>
  );
}

function Stars({ value }) {
  const v = Math.round(value || 0);
  return (
    <span className="mmc-gr-stars" role="img" aria-label={`${value} out of 5`}>
      {'★'.repeat(v)}<span className="mmc-gr-stars-off">{'★'.repeat(5 - v)}</span>
    </span>
  );
}

function Avatar({ r }) {
  return r.photo
    ? <img className="mmc-gr-avatar" src={r.photo} alt="" referrerPolicy="no-referrer" loading="lazy" />
    : <span className="mmc-gr-avatar">{(r.author || '?')[0]}</span>;
}

function ReviewCard({ r, onOpen, live }) {
  const textRef = useRef(null);
  const [clipped, setClipped] = useState(false);
  const text = r.text || 'Rated us without a written review.';

  useLayoutEffect(() => {
    const el = textRef.current;
    if (!el) return undefined;
    const check = () => setClipped(el.scrollHeight > el.clientHeight + 1);
    check();
    window.addEventListener('resize', check);
    return () => window.removeEventListener('resize', check);
  }, [text]);

  return (
    <article className="mmc-gr-card">
      <header>
        <Avatar r={r} />
        <div className="mmc-gr-who">
          {r.authorUrl
            ? <a href={r.authorUrl} target="_blank" rel="noopener noreferrer">{r.author}</a>
            : <strong>{r.author}</strong>}
          {r.when ? <small>{r.when}</small> : null}
        </div>
        {live && <GoogleG />}
      </header>
      <Stars value={r.rating} />
      <p ref={textRef} className="mmc-gr-text">{text}</p>
      {clipped && (
        <button type="button" className="mmc-gr-more" onClick={() => onOpen(r)}>
          Read more
        </button>
      )}
    </article>
  );
}

function ReviewModal({ r, onClose }) {
  useEffect(() => {
    const onKey = (e) => { if (e.key === 'Escape') onClose(); };
    window.addEventListener('keydown', onKey);
    const prev = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      window.removeEventListener('keydown', onKey);
      document.body.style.overflow = prev;
    };
  }, [onClose]);

  return (
    <div className="mmc-gr-modal" role="dialog" aria-modal="true" aria-label={`Review by ${r.author}`} onClick={onClose}>
      <div className="mmc-gr-modal-box" onClick={(e) => e.stopPropagation()}>
        <button type="button" className="mmc-gr-modal-close" onClick={onClose} aria-label="Close">×</button>
        <header>
          <Avatar r={r} />
          <div className="mmc-gr-who">
            <strong>{r.author}</strong>
            {r.when ? <small>{r.when}</small> : null}
          </div>
          <GoogleG size={22} />
        </header>
        <Stars value={r.rating} />
        <p>{r.text}</p>
      </div>
    </div>
  );
}

function ShareExperience({ url }) {
  const [hover, setHover] = useState(0);
  const go = () => window.open(url, '_blank', 'noopener,noreferrer');

  return (
    <div className="mmc-gr-cta">
      <div className="mmc-gr-cta-copy">
        <span className="mmc-gr-cta-eyebrow">Your story matters</span>
        <h3>Did we help you choose with clarity?</h3>
        <p>Share your experience on Google. A few honest words can help the next student find the right path.</p>
      </div>
      <div className="mmc-gr-cta-action">
        <div className="mmc-gr-rate" onMouseLeave={() => setHover(0)}>
          {[1, 2, 3, 4, 5].map((n) => (
            <button
              key={n}
              type="button"
              className={`mmc-gr-rate-star${n <= hover ? ' is-on' : ''}`}
              onMouseEnter={() => setHover(n)}
              onFocus={() => setHover(n)}
              onBlur={() => setHover(0)}
              onClick={go}
              aria-label={`Rate us ${n} out of 5 on Google`}
            >★</button>
          ))}
        </div>
        <span className="mmc-gr-rate-hint">{hover ? RATE_LABELS[hover] : 'Tap a star to rate us on Google'}</span>
        <button type="button" className="mmc-gr-cta-btn" onClick={go}>
          <GoogleG size={16} /> Write a Google review
        </button>
      </div>
    </div>
  );
}

export default function GoogleReviews() {
  const [data, setData] = useState(null);
  const [failed, setFailed] = useState(false);
  const [open, setOpen] = useState(null);
  const trackRef = useRef(null);
  const [edge, setEdge] = useState({ start: true, end: false });

  useEffect(() => {
    let alive = true;
    const load = () =>
      api.get('/google-reviews')
        .then((res) => { if (alive) { setData(res.data); setFailed(false); } })
        .catch(() => { if (alive) setFailed(true); });
    load();
    const timer = setInterval(load, 10 * 60 * 1000); // keep the section fresh while the page stays open
    return () => { alive = false; clearInterval(timer); };
  }, []);

  const updateEdges = useCallback(() => {
    const el = trackRef.current;
    if (!el) return;
    setEdge({
      start: el.scrollLeft <= 4,
      end: el.scrollLeft + el.clientWidth >= el.scrollWidth - 4,
    });
  }, []);

  useEffect(() => {
    updateEdges();
    window.addEventListener('resize', updateEdges);
    return () => window.removeEventListener('resize', updateEdges);
  }, [data, updateEdges]);

  const scrollBy = (dir) => {
    const el = trackRef.current;
    if (!el) return;
    const card = el.querySelector('.mmc-gr-card');
    const step = (card ? card.offsetWidth : 300) + 18;
    el.scrollBy({ left: dir * step, behavior: 'smooth' });
  };

  if (!data && !failed) return null; // still loading - avoid flashing sample content

  const live = !!(data && data.configured && !data.error && data.reviews?.length);
  const reviews = live ? data.reviews : FALLBACK_REVIEWS;
  const writeUrl = live ? data.writeReviewUrl : '';

  return (
    <section className="mmc-gr">
      <div className="container">
        <div className="mmc-gr-head">
          <div>
            <span className="mmc-gr-eyebrow">{live ? 'Reviews from Google' : 'Student feedback'}</span>
            <h2>{live ? 'What people say about us on Google' : 'What our students say about us'}</h2>
          </div>
          {live && (
            <div className="mmc-gr-score">
              <GoogleG size={26} />
              <strong>{data.rating ? data.rating.toFixed(1) : '-'}</strong>
              <div>
                <Stars value={data.rating} />
                <small>{data.totalCount} Google reviews</small>
              </div>
            </div>
          )}
        </div>

        <div className="mmc-gr-carousel">
          <button type="button" className="mmc-gr-nav mmc-gr-nav--prev" onClick={() => scrollBy(-1)} disabled={edge.start} aria-label="Previous reviews">‹</button>
          <div className="mmc-gr-track" ref={trackRef} onScroll={updateEdges}>
            {reviews.map((r, i) => (
              <ReviewCard key={`${r.author}-${i}`} r={r} live={live} onOpen={setOpen} />
            ))}
          </div>
          <button type="button" className="mmc-gr-nav mmc-gr-nav--next" onClick={() => scrollBy(1)} disabled={edge.end} aria-label="Next reviews">›</button>
        </div>

        {live && data.mapsUrl && (
          <div className="mmc-gr-actions">
            <a className="mmc-gr-btn" href={data.mapsUrl} target="_blank" rel="noopener noreferrer">
              See all {data.totalCount ? `${data.totalCount} ` : ''}reviews on Google
            </a>
          </div>
        )}

        {writeUrl && <ShareExperience url={writeUrl} />}
      </div>

      {open && <ReviewModal r={open} onClose={() => setOpen(null)} />}
    </section>
  );
}