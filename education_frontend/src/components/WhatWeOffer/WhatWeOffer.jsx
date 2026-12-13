import React from 'react';
import { Link } from 'react-router-dom';
import MotionReveal from '../../motion/MotionReveal.jsx';
import AnimatedText from '../../motion/AnimatedText.jsx';
import OutlineIcon from '../icons/OutlineIcon.jsx';
import './WhatWeOffer.css';

const OFFERS = [
  {
    to: '/career-assessment',
    icon: 'clock',
    n: '01',
    slot: 'p1',
    title: 'Career assessment',
    description: 'Map aptitude, interest and personality to the right stream.',
    tone: 'blue',
  },
  {
    to: '/kcet-predictor',
    icon: 'cap',
    n: '02',
    slot: 'p2',
    title: 'KCET predictor',
    description: 'See Safe, Moderate and Dream colleges from live cutoffs.',
    tone: 'orange',
  },
  {
    to: '/pgcet-predictor',
    icon: 'doc',
    n: '03',
    slot: 'p3',
    title: 'PGCET predictor',
    description: 'Match postgraduate courses by rank, category and preference.',
    tone: 'blue',
  },
  {
    to: '/college-compare',
    icon: 'scale',
    n: '04',
    slot: 'p4',
    title: 'College compare',
    description: 'Weigh fees, courses and rankings side by side before you shortlist.',
    tone: 'orange',
  },
  {
    to: '/college-admission-enquiry',
    icon: 'diamond',
    n: '05',
    slot: 'p5',
    title: 'Admission support',
    description: 'Counsellor follow-through on documents, enquiries and joining.',
    tone: 'blue',
  },
  {
    to: '/contact',
    icon: 'chat',
    n: '06',
    slot: 'p6',
    title: 'Expert guidance',
    description: 'One-on-one mentorship to turn results into a clear decision.',
    tone: 'orange',
  },
];

function OfferCard({ offer }) {
  return (
    <Link
      to={offer.to}
      className={`mmc-orbit-card mmc-orbit-card--${offer.slot} mmc-orbit-card--${offer.tone}`}
      aria-label={`${offer.title}. ${offer.description}`}
    >
      <span className="mmc-orbit-icon" aria-hidden="true">
        <OutlineIcon name={offer.icon} size={18} />
      </span>
      <span className="mmc-orbit-n">{offer.n}</span>
      <strong className="mmc-orbit-title">{offer.title}</strong>
      <span className="mmc-orbit-text">{offer.description}</span>
      <span className="mmc-orbit-go" aria-hidden="true">
        <OutlineIcon name="arrow" size={13} />
      </span>
    </Link>
  );
}

/* ---------- Compass hub geometry (viewBox 400 x 400, centre 200,200) ---------- */
const BLUE = '#0174cc';
const ORANGE = '#f57c00';

// Degrees are measured clockwise from the top (12 o'clock).
const polar = (r, deg) => {
  const a = ((deg - 90) * Math.PI) / 180;
  return [+(200 + r * Math.cos(a)).toFixed(2), +(200 + r * Math.sin(a)).toFixed(2)];
};

// 72 degree-ticks around the dial, a longer one every 30 degrees.
const TICKS = Array.from({ length: 72 }, (_, i) => {
  const deg = i * 5;
  const major = i % 6 === 0;
  const [x1, y1] = polar(major ? 169 : 177, deg);
  const [x2, y2] = polar(186, deg);
  return { x1, y1, x2, y2, major };
});

// Sweep trail: 9 arc segments that fade out behind the leading dot.
const SWEEP_R = 156;
const SWEEP = Array.from({ length: 9 }, (_, i) => {
  const [sx, sy] = polar(SWEEP_R, -(i + 1) * 9);
  const [ex, ey] = polar(SWEEP_R, -i * 9);
  return {
    d: `M${sx} ${sy} A${SWEEP_R} ${SWEEP_R} 0 0 1 ${ex} ${ey}`,
    opacity: +(0.95 - i * 0.1).toFixed(2),
  };
});
const [HEAD_X, HEAD_Y] = polar(SWEEP_R, 0);

// One node per offer card, pointing at the card's position, same blue/orange tones.
const NODES = [
  { deg: 310, color: BLUE }, // 01 top-left
  { deg: 270, color: ORANGE }, // 02 left
  { deg: 230, color: BLUE }, // 03 bottom-left
  { deg: 50, color: ORANGE }, // 04 top-right
  { deg: 90, color: BLUE }, // 05 right
  { deg: 130, color: ORANGE }, // 06 bottom-right
].map((n) => {
  const [x, y] = polar(SWEEP_R, n.deg);
  return { ...n, x, y };
});

function OrbitHub() {
  return (
    <div className="mmc-orbit-hub">
      <svg className="mmc-orbit-hub-svg" viewBox="0 0 400 400" role="img" aria-label="Map My Career 360">
        <defs>
          <radialGradient id="mmc-hub-core" cx="50%" cy="38%" r="75%">
            <stop offset="0%" stopColor="#1d5f9f" />
            <stop offset="55%" stopColor="#123f6b" />
            <stop offset="100%" stopColor="#0a2540" />
          </radialGradient>
          <linearGradient id="mmc-hub-rim" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor={BLUE} />
            <stop offset="100%" stopColor={ORANGE} />
          </linearGradient>
        </defs>

        {/* Dial plate */}
        <circle cx="200" cy="200" r="194" fill="#ffffff" />
        <circle cx="200" cy="200" r="194" fill="none" stroke="url(#mmc-hub-rim)" strokeWidth="3" />

        {/* Rotating degree scale */}
        <g className="mmc-hub-ticks">
          {TICKS.map((t, i) => (
            <line
              key={i}
              x1={t.x1}
              y1={t.y1}
              x2={t.x2}
              y2={t.y2}
              stroke={t.major ? '#0f3a63' : '#9db8d0'}
              strokeWidth={t.major ? 2.4 : 1.2}
              strokeLinecap="round"
            />
          ))}
        </g>

        {/* Track */}
        <circle cx="200" cy="200" r={SWEEP_R} fill="none" stroke="#e3eef8" strokeWidth="6" />

        {/* Radar-style sweep */}
        <g className="mmc-hub-sweep">
          {SWEEP.map((s, i) => (
            <path
              key={i}
              d={s.d}
              fill="none"
              stroke={ORANGE}
              strokeWidth="6"
              strokeOpacity={s.opacity}
            />
          ))}
          <circle cx={HEAD_X} cy={HEAD_Y} r="8" fill={ORANGE} stroke="#fff" strokeWidth="3" />
        </g>

        {/* One node per offer */}
        {NODES.map((n) => (
          <g key={n.deg}>
            <circle cx={n.x} cy={n.y} r="11" fill="#fff" stroke={n.color} strokeWidth="2.5" />
            <circle cx={n.x} cy={n.y} r="4.5" fill={n.color} />
          </g>
        ))}

        {/* Core */}
        <circle cx="200" cy="200" r="132" fill="url(#mmc-hub-core)" />
        <circle
          cx="200"
          cy="200"
          r="122"
          fill="none"
          stroke="#ffffff"
          strokeOpacity="0.22"
          strokeWidth="1.2"
          strokeDasharray="2 6"
          strokeLinecap="round"
        />

        <text
          x="200"
          y="216"
          textAnchor="middle"
          fill="#ffffff"
          fontFamily="Inter, system-ui, sans-serif"
          fontSize="92"
          fontWeight="800"
          letterSpacing="-4"
        >
          360
          <tspan fill={ORANGE} fontSize="44" dy="-34" letterSpacing="0">
            °
          </tspan>
        </text>
        <text
          x="200"
          y="248"
          textAnchor="middle"
          fill="#ffffff"
          fontFamily="Inter, system-ui, sans-serif"
          fontSize="21"
          fontWeight="700"
          letterSpacing="0.5"
        >
          Map My Career
        </text>
        <rect x="178" y="260" width="44" height="3.5" rx="1.75" fill={ORANGE} />
        <text
          x="200"
          y="286"
          textAnchor="middle"
          fill="#a9cdeb"
          fontFamily="Inter, system-ui, sans-serif"
          fontSize="12.5"
          fontWeight="500"
        >
          Assessment to admission
        </text>

        {/* Fixed north marker */}
        <polygon points="190,2 210,2 200,20" fill={ORANGE} stroke="#fff" strokeWidth="2" strokeLinejoin="round" />
      </svg>
    </div>
  );
}

export default function WhatWeOffer() {
  return (
    <section className="section mmc-offer-section" aria-labelledby="mmc-offer-heading">
      <div className="container">
        <MotionReveal className="mmc-offer-head">
          <p className="mmc-section-eyebrow mmc-heading-italic">
            <AnimatedText mark="offer">What we offer</AnimatedText>
          </p>
          <h2 id="mmc-offer-heading" className="mmc-heading-italic">
            <AnimatedText mark="admission">Tools that take you from assessment to admission</AnimatedText>
          </h2>
        </MotionReveal>

        <div className="mmc-orbit">
          <svg className="mmc-orbit-lines" viewBox="0 0 1100 680" aria-hidden="true" preserveAspectRatio="none">
            <path d="M550 108 A372 232 0 0 0 550 572" fill="none" stroke="#9ec8ea" strokeWidth="1.6" strokeDasharray="5 7" />
            <path d="M550 108 A372 232 0 0 1 550 572" fill="none" stroke="#f3c48d" strokeWidth="1.6" strokeDasharray="5 7" />
            <line x1="322" y1="86" x2="448" y2="214" stroke="#7eb6e6" strokeWidth="1.6" strokeDasharray="5 6" />
            <line x1="300" y1="332" x2="392" y2="330" stroke="#f0b15a" strokeWidth="1.6" strokeDasharray="5 6" />
            <line x1="322" y1="574" x2="448" y2="448" stroke="#7eb6e6" strokeWidth="1.6" strokeDasharray="5 6" />
            <line x1="778" y1="86" x2="652" y2="214" stroke="#f0b15a" strokeWidth="1.6" strokeDasharray="5 6" />
            <line x1="800" y1="332" x2="708" y2="330" stroke="#7eb6e6" strokeWidth="1.6" strokeDasharray="5 6" />
            <line x1="778" y1="574" x2="652" y2="448" stroke="#f0b15a" strokeWidth="1.6" strokeDasharray="5 6" />
          </svg>

          <OrbitHub />

          {OFFERS.map((offer) => (
            <OfferCard key={offer.to} offer={offer} />
          ))}
        </div>
      </div>
    </section>
  );
}