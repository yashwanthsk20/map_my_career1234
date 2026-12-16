import React, { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import api from '../../api/api.js';
import './StatsCounter.css';


const DEFAULT_LOGOS = [
  { _id: 'd1', text: 'KCET' }, { _id: 'd2', text: 'PGCET' }, { _id: 'd3', text: 'VTU' }, { _id: 'd4', text: 'KEA' },
  { _id: 'd5', text: 'COMEDK' }, { _id: 'd6', text: 'AICTE' }, { _id: 'd7', text: 'UGC' }, { _id: 'd8', text: 'NBA' },
];

// Known names keep their own icon; any news text gets the megaphone icon
const KNOWN_MARKS = {
  KCET: 'hex', PGCET: 'book', VTU: 'shield', KEA: 'circle', COMEDK: 'wave', AICTE: 'a', UGC: 'grid', NBA: 'bars',
};

function Mark({ type }) {
  return (
    <svg className="mmc-logo-mark" viewBox="0 0 24 24" aria-hidden="true">
      {type === 'hex' && <path d="M12 3 20 8v8l-8 5-8-5V8z" />}
      {type === 'book' && <path d="M5 5h12v14H8a3 3 0 0 1-3-3zM8 5v11" />}
      {type === 'shield' && <path d="M12 3 20 7v6c0 5-3.5 8-8 9-4.5-1-8-4-8-9V7z" />}
      {type === 'circle' && (<><circle cx="12" cy="12" r="8" /><circle cx="12" cy="12" r="3" /></>)}
      {type === 'wave' && (
        <>
          <circle cx="12" cy="12" r="8" />
          <path d="M7 14c1.5-1.4 3-2.1 5-2.1s3.5.7 5 2.1M8 11c1.2-1.1 2.4-1.6 4-1.6s2.8.5 4 1.6" />
        </>
      )}
      {type === 'a' && <path d="M6 19 12 5l6 14M8.5 13h7" />}
      {type === 'grid' && (
        <>
          <rect x="4" y="4" width="6" height="6" rx="1" /><rect x="14" y="4" width="6" height="6" rx="1" />
          <rect x="4" y="14" width="6" height="6" rx="1" /><rect x="14" y="14" width="6" height="6" rx="1" />
        </>
      )}
      {type === 'bars' && <path d="M5 18V9M12 18V6M19 18v-7" />}
      {type === 'news' && <path d="M4 10v4h3l5 4V6L7 10H4zM15.5 9a4 4 0 0 1 0 6" />}
    </svg>
  );
}

function LogoItem({ item }) {
  const text = item.text;
  const mark = KNOWN_MARKS[String(text).trim().toUpperCase()] || 'news';
  const inner = (<><Mark type={mark} />{text}</>);
  const link = (item.link || '').trim();

  if (link && /^https?:\/\//i.test(link)) {
    return <a className="mmc-logo-item" href={link} target="_blank" rel="noopener noreferrer">{inner}</a>;
  }
  if (link) {
    return <Link className="mmc-logo-item" to={link.startsWith('/') ? link : `/${link}`}>{inner}</Link>;
  }
  return <span className="mmc-logo-item">{inner}</span>;
}

export default function StatsCounter() {
  const [items, setItems] = useState(DEFAULT_LOGOS);

  useEffect(() => {
    api.get('/ticker')
      .then((res) => { if (res.data.items && res.data.items.length) setItems(res.data.items); })
      .catch(() => {});
  }, []);

  const loop = useMemo(() => {
    let base = items;
    while (base.length < 8) base = [...base, ...items]; // keep the strip full when there are few items
    return [...base, ...base];
  }, [items]);

  return (
    <section className="mmc-stats" aria-label="Exam boards, news and announcements">
      <div className="mmc-logo-marquee">
        <div className="mmc-logo-track">
          {loop.map((item, i) => (
            <LogoItem key={`${item._id}-${i}`} item={item} />
          ))}
        </div>
      </div>
    </section>
  );
}