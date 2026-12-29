import React, { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import api, { getImageUrl } from '../../api/api.js';
import StatsCounter from '../../components/StatsCounter/StatsCounter.jsx';
import OutlineIcon from '../../components/icons/OutlineIcon.jsx';
import MotionReveal from '../../motion/MotionReveal.jsx';
import ScrollCard from '../../motion/ScrollCard.jsx';
import AnimatedText from '../../motion/AnimatedText.jsx';
import useMotionPointer from '../../motion/useMotionPointer.js';
import '../../components/HeroHome/HeroHome.css';
import '../Home/Home.css';
import './About.css';
import './AboutStory.css';
import '../Gallery/Gallery.css';

/* Change this if your subscription page uses a different route */
const SUBSCRIPTION_PATH = '/subscription';

/* ---------------- Content ---------------- */
const TEAM = [
  {
    initials: 'RM',
    name: 'Rajeev M P',
    role: 'Career Counsellor',
    detail: 'Sales Head',
    tone: 'lime',
    photo: '/images/rajeev.png',
    text: 'Leads counselling conversations — assessment, stream choice, and the plan that follows.',
  },
  {
    initials: 'RK',
    name: 'Rakshith Kumar B G',
    role: 'Admissions Head',
    detail: 'Partnerships',
    tone: 'teal',
    photo: '/images/raksith.png',
    text: 'Handles college shortlists and admission follow-through until the student joins.',
  },
  {
    initials: 'RG',
    name: 'Raghavendra M',
    role: 'Operations Head',
    detail: 'Marketing',
    tone: 'ink',
    photo: '/images/raghu.png',
    text: 'Keeps sessions, documents, and day-to-day operations moving for every student on the desk.',
  },
];

const GALLERY_PREVIEW_COUNT = 4;

/* ---------------- Small local pieces ---------------- */
function PersonMark({ member }) {
  const [failed, setFailed] = useState(false);
  return (
    <div className={`mmc-about-person-mark mmc-about-person-mark--${member.tone}`}>
      {member.photo && !failed ? (
        <img src={member.photo} alt={member.name} loading="lazy" onError={() => setFailed(true)} />
      ) : (
        member.initials
      )}
    </div>
  );
}

function GalleryPreview() {
  const [images, setImages] = useState([]);

  useEffect(() => {
    api.get('/gallery').then((res) => setImages(res.data.images || [])).catch(() => {});
  }, []);

  if (!images.length) return null;
  const preview = images.slice(0, GALLERY_PREVIEW_COUNT);

  return (
    <section className="mmc-about-gallery" aria-labelledby="mmc-gallery-heading">
      <div className="container">
        <div className="mmc-gal-head">
          <div>
            <p className="mmc-section-eyebrow">Gallery</p>
            <h2 id="mmc-gallery-heading">Scholarships &amp; welcome kits</h2>
            <p className="mmc-gal-sub">Students we have supported, in their own moments.</p>
          </div>
          <Link to="/gallery" className="mmc-gal-more">
            View all photos <OutlineIcon name="arrow" size={14} />
          </Link>
        </div>

        <div className="mmc-gal-grid mmc-gal-grid--four">
          {preview.map((g) => (
            <Link key={g._id} to={`/gallery/${g._id}`} className="mmc-gal-card">
              <span className="mmc-gal-thumb">
                <img src={getImageUrl(g.image)} alt={g.title || 'Gallery photo'} loading="lazy" />
              </span>
              {g.title && <span className="mmc-gal-name">{g.title}</span>}
            </Link>
          ))}
        </div>

        {images.length > GALLERY_PREVIEW_COUNT && (
          <p className="mmc-gal-count">
            Showing {GALLERY_PREVIEW_COUNT} of {images.length} photos
          </p>
        )}
      </div>
    </section>
  );
}

/* ---------------- Page ---------------- */
export default function About() {
  const rootRef = useRef(null);
  useMotionPointer(rootRef);

  const scrollToStory = () => {
    document.getElementById('mmc-about-story')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  return (
    <div className="mmc-about" ref={rootRef}>
      {/* Hero */}
      <section className="mmc-about-hero" aria-label="About MapMyCareer360">
        <div className="container mmc-about-hero-stage">
          <div className="mmc-about-hero-copy">
            <p className="mmc-about-kicker">About · MapMyCareer360</p>
            <h1>
              <AnimatedText mark="direction">Every student deserves the right direction.</AnimatedText>
            </h1>
            <h2 className="mmc-about-subtitle">We are here to make that journey clearer.</h2>
            <p className="mmc-about-lead">
              MapMyCareer360 brings career assessment, personalised guidance and admission support together to help
              students make informed decisions about their education and future.
            </p>
            <div className="mmc-about-hero-actions">
              <button type="button" className="mmc-about-btn mmc-about-btn--orange" onClick={scrollToStory}>
                Our Story <OutlineIcon name="arrow" size={16} />
              </button>
              <Link to={SUBSCRIPTION_PATH} className="mmc-about-btn mmc-about-btn--ghost">
                View Subscription Plans
              </Link>
            </div>
          </div>

          <div className="mmc-about-hero-visual">
            <div className="mmc-about-hero-frame">
              <img src="/images/welcome1.jpeg" alt="" loading="eager" />
            </div>
          </div>
        </div>
      </section>

      <StatsCounter />

      {/* Our story */}
      <section id="mmc-about-story" className="mmc-about-story">
        <div className="container">
          <article className="mmc-about-story-body">
            <MotionReveal>
              <p className="mmc-section-eyebrow">Our Story</p>
              <h2>
                <AnimatedText>Where It All Began.</AnimatedText>
              </h2>
            </MotionReveal>

            <p>
              MapMyCareer360 was born from conversations with students and a realisation that stayed with us —{' '}
              <strong>ambition was never the problem; access to the right guidance often was.</strong>
            </p>
            <p>
              During our early journey of interacting with students through student networks, we came across many young
              individuals, particularly from rural areas and Tier 2 and Tier 3 cities, who had big dreams and the
              determination to achieve them. However, when it came to making important decisions about their education
              and careers, many were unsure about what to do next or where to find the right guidance.
            </p>
            <p>
              We realised that the confusion often begins after Class 10, when students have to choose between Science,
              Commerce and Arts, and becomes even more challenging after Class 12, with countless courses, colleges and
              career opportunities to consider.
            </p>
            <p>
              While parents want the best for their children, keeping up with today's rapidly evolving education system
              can be challenging alongside their professional and family responsibilities. The gap between students'
              aspirations, updated educational opportunities and accessible guidance became increasingly evident to us.
            </p>
            <p>
              Having recently experienced the education system ourselves, we understood how important it was to have
              someone who could relate to students, understand their aspirations and guide them without making the
              process more complicated.
            </p>
            <p>
              That is when we envisioned MapMyCareer360 — a platform that brings students closer to the right guidance,
              suitable educational opportunities and informed career decisions.
            </p>
            <p>
              Our belief is simple: every student deserves the opportunity to pursue their dreams, regardless of where
              they come from or their financial background. Through personalised guidance, suitable college
              recommendations and scholarship opportunities, we aim to make better education choices more accessible and
              meaningful.
            </p>
            <p className="mmc-about-story-close">
              And that is where our journey began — with a simple intention to make the right direction accessible to
              every student.
            </p>
          </article>
        </div>
      </section>

      {/* Mission */}
      <section className="mmc-about-mv mmc-about-mv--mission" aria-labelledby="mmc-mission-heading">
        <div className="container mmc-about-mv-panel">
          <MotionReveal variant="left" className="mmc-about-mv-media">
            <img src="/images/mission1.png" alt="" loading="lazy" />
            <span className="mmc-about-mv-badge">Mission</span>
          </MotionReveal>
          <MotionReveal className="mmc-about-mv-copy">
            <p className="mmc-section-eyebrow">Our Mission</p>
            <h2 id="mmc-mission-heading">
              <AnimatedText>Informed decisions, every step.</AnimatedText>
            </h2>
            <p>
              Students need direction, not guesswork. We stay with them from stream choice after 10th through college admission and placement prep.
            </p>
            <ul className="mmc-about-mv-points">
              <li>Assessment before applications</li>
              <li>Live cutoff predictors</li>
              <li>Counsellor follow-through</li>
            </ul>
          </MotionReveal>
        </div>
      </section>

      {/* Vision */}
      <section className="mmc-about-mv mmc-about-mv--vision" aria-labelledby="mmc-vision-heading">
        <div className="container mmc-about-mv-panel mmc-about-mv-panel--flip">
          <MotionReveal className="mmc-about-mv-copy">
            <p className="mmc-section-eyebrow">Our Vision</p>
            <h2 id="mmc-vision-heading">
              <AnimatedText>Bridge potential and opportunity.</AnimatedText>
            </h2>
            <p>
              MapMyCareer360 charts a clear path — assessment, KCET &amp; PGCET predictors, and admission support.
            </p>
            <ul className="mmc-about-mv-points mmc-about-mv-points--orange">
              <li>Clear stream mapping</li>
              <li>College shortlists that fit</li>
              <li>Support until you join</li>
            </ul>
          </MotionReveal>
          <MotionReveal variant="right" className="mmc-about-mv-media">
            <img src="/images/vision1.png" alt="" loading="lazy" />
            <span className="mmc-about-mv-badge mmc-about-mv-badge--orange">Vision</span>
          </MotionReveal>
        </div>
      </section>

      {/* Gallery (4 photos, rest on /gallery) */}
      <GalleryPreview />

      {/* Team */}
      <section className="mmc-about-team">
        <div className="container">
          <MotionReveal className="mmc-about-team-head">
            <p className="mmc-section-eyebrow">The desk</p>
            <h2>
              <AnimatedText>People behind the map</AnimatedText>
            </h2>
            <p>Counsellors and operators who stay with students through every step.</p>
          </MotionReveal>
          <div className="mmc-about-team-grid mmc-scroll-stage">
            {TEAM.map((member, i) => (
              <ScrollCard key={member.name} index={i} className={`mmc-about-person mmc-about-person--${member.tone}`}>
                <span className="mmc-about-person-badge">
                  <OutlineIcon name="handshake" size={14} />
                  {member.detail}
                </span>
                <PersonMark member={member} />
                <strong>{member.name}</strong>
                <span>{member.role}</span>
                <p>{member.text}</p>
              </ScrollCard>
            ))}
          </div>
        </div>
      </section>

      {/* CTA */}
      <section className="mmc-cta-band">
        <div className="container mmc-cta-band-inner">
          <MotionReveal strong>
            <h2>
              <AnimatedText>Ready to map your career?</AnimatedText>
            </h2>
            <p>Talk to our counsellors and take the first step today.</p>
          </MotionReveal>
          <MotionReveal delay={90}>
            <Link to="/register" className="btn btn-ink">
              Get started free <OutlineIcon name="arrow" size={16} />
            </Link>
          </MotionReveal>
        </div>
      </section>
    </div>
  );
}