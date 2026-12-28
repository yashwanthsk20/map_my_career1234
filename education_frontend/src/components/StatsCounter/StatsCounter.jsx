import React, { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import api from '../../api/api.js';
import './StatsCounter.css';

const DEFAULT_LOGOS = ['KCET', 'PGCET', 'VTU', 'KEA', 'COMEDK', 'AICTE', 'UGC', 'NBA'].map((text) => ({ _id: text, text }));

const KNOWN_MARKS = { KCET: 'hex', PGCET: 'book', VTU: 'shield', KEA: 'circle', COMEDK: 'wave', AICTE: 'a', UGC: 'grid', NBA: 'bars' };

const PATHS = {
  hex: 'M12 3 20 8v8l-8 5-8-5V8z',
  book: 'M5 5h12v14H8a3 3 0 0 1-3-3zM8 5v11',
  shield: 'M12 3 20 7v6c0 5-3.5 8-8 9-4.5-1-8-4-8-9V7z',
  circle: 'M4 12a8 8 0 1 0 16 0a8 8 0 1 0-16 0M9 12a3 3 0 1 0 6 0a3 3 0 1 0-6 0',
  wave: 'M4 12a8 8 0 1 0 16 0a8 8 0 1 0-16 0M7 14c1.5-1.4 3-2.1 5-2.1s3.5.7 5 2.1M8 11c1.2-1.1 2.4-1.6 4-1.6s2.8.5 4 1.6',
  a: 'M6 19 12 5l6 14M8.5 13h7',
  grid: 'M4 4h6v6H4zM14 4h6v6h-6zM4 14h6v6H4zM14 14h6v6h-6z',
  bars: 'M5 18V9M12 18V6M19 18v-7',
  news: 'M4 10v4h3l5 4V6L7 10H4zM15.5 9a4 4 0 0 1 0 6',
};

function LogoItem({ item }) {
  const mark = KNOWN_MARKS[String(item.text).trim().toUpperCase()] || 'news';
  const inner = (
    <>
      <svg className="mmc-logo-mark" viewBox="0 0 24 24" aria-hidden="true"><path d={PATHS[mark]} /></svg>
      {item.text}
    </>
  );
  const link = (item.link || '').trim();
  if (/^https?:\/\//i.test(link)) {
    return <a className="mmc-logo-item" href={link} target="_blank" rel="noopener noreferrer">{inner}</a>;
  }
  if (link) {
    return <Link className="mmc-logo-item" to={link.startsWith('/') ? link : `/${link}`}>{inner}</Link>;
  }
  return <span className="mmc-logo-item">{inner}</span>;
}

export default function StatsCounter() {
  const [items, setItems] = useState(DEFAULT_LOGOS);
  const [seconds, setSeconds] = useState(6); // per item; higher is slower

  useEffect(() => {
    api.get('/ticker')
      .then((res) => { if (res.data.items?.length) setItems(res.data.items); })
      .catch(() => {});
    api.get('/ticker-speed').then((res) => setSeconds(res.data.seconds)).catch(() => {});
  }, []);

  const loop = useMemo(() => {
    let base = items;
    while (base.length < 8) base = [...base, ...items];
    return [...base, ...base];
  }, [items]);

  return (
    <section className="mmc-stats" aria-label="Exam boards, news and announcements">
      <div className="mmc-logo-marquee">
        <div className="mmc-logo-track" style={{ animationDuration: `${(loop.length / 2) * seconds}s` }}>
          {loop.map((item, i) => <LogoItem key={`${item._id}-${i}`} item={item} />)}
        </div>
      </div>
    </section>
  );
}