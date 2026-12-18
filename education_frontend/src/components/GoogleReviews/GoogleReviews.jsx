import React, { useEffect, useState } from 'react';
import api from '../../api/api.js';
import './GoogleReviews.css';

// Shown ONLY when live Google reviews are not available (API key not set, Google error, or no reviews yet).
// Replace these with real feedback, or remove them, once the live Google feed is working.
const FALLBACK_REVIEWS = [
  { author: 'Ananya R.', rating: 5, text: 'The counselling team explained every college option clearly and helped me choose the right branch after KCET.' },
  { author: 'Rahul K.', rating: 5, text: 'Very helpful guidance on rank and cutoffs. The predictor saved us a lot of confusion during counselling.' },
  { author: 'Meghana S.', rating: 4, text: 'Friendly and professional support from start to admission. Highly recommended for parents and students.' },
];

function Stars({ value }) {
  const v = Math.round(value || 0);
  return <span className="mmc-gr-stars" aria-label={`${value} out of 5`}>{'★'.repeat(v)}{'☆'.repeat(5 - v)}</span>;
}

export default function GoogleReviews() {
  const [data, setData] = useState(null);
  const [failed, setFailed] = useState(false);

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

  if (!data && !failed) return null; // still loading - avoid flashing sample content

  const live = !!(data && data.configured && !data.error && data.reviews?.length);
  const reviews = live ? data.reviews : FALLBACK_REVIEWS;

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
              <strong>{data.rating ? data.rating.toFixed(1) : '-'}</strong>
              <Stars value={data.rating} />
              <small>{data.totalCount} Google reviews</small>
            </div>
          )}
        </div>

        <div className="mmc-gr-grid">
          {reviews.map((r, i) => (
            <article className="mmc-gr-card" key={`${r.author}-${i}`}>
              <header>
                {r.photo ? <img src={r.photo} alt="" referrerPolicy="no-referrer" loading="lazy" /> : <span className="mmc-gr-avatar">{r.author[0]}</span>}
                <div>
                  {r.authorUrl ? <a href={r.authorUrl} target="_blank" rel="noopener noreferrer">{r.author}</a> : <strong>{r.author}</strong>}
                  {r.when ? <small>{r.when}</small> : null}
                </div>
              </header>
              <Stars value={r.rating} />
              <p>{r.text || 'Rated this place without a written review.'}</p>
            </article>
          ))}
        </div>

        {live && (data.mapsUrl || data.writeReviewUrl) && (
          <div className="mmc-gr-actions">
            {data.mapsUrl && (
              <a className="mmc-gr-btn" href={data.mapsUrl} target="_blank" rel="noopener noreferrer">
                See all reviews on Google
              </a>
            )}
            {data.writeReviewUrl && (
              <a className="mmc-gr-btn" href={data.writeReviewUrl} target="_blank" rel="noopener noreferrer">
                Write a review
              </a>
            )}
          </div>
        )}
      </div>
    </section>
  );
}
