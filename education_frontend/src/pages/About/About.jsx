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
import '../Gallery/Gallery.css';

/* ---------------- Content (was aboutContent.js) ---------------- */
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

const STORY_PHASES = [
  {
    phase: 'Beginning',
    title: 'Direction, not guesswork',
    text: 'A first conversation covers interests, strengths, and the decision the student is facing — stream, course, or college.',
  },
  {
    phase: 'Growth',
    title: 'After 10th',
    text: 'Stream choice comes from aptitude and interest together, so the next two years point toward a course the student can finish.',
  },
  {
    phase: 'Transformation',
    title: 'Admission',
    text: 'Shortlists use KCET and PGCET cutoffs, fees, and courses. Counsellors stay with documents and follow-through until the student joins.',
  },
  {
    phase: 'Future',
    title: 'Placement prep',
    text: 'After admission, the same desk helps with course fit and the steps that lead toward placement.',
  },
];

const STORY_POINTS = [
  {
    title: 'Who we work with',
    text: 'Students from Class 9 onward, undergraduates, and early professionals considering a change of direction.',
  },
  {
    title: 'How sessions work',
    text: 'One-on-one counselling at the Kasturi Nagar office or over a video call. Recent scores help, but nothing is required in advance.',
  },
  {
    title: 'What stays in one place',
    text: 'Assessment, stream and course selection, college shortlisting, and counsellor follow-through — so the path does not restart at each step.',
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
              <AnimatedText mark="generation">Empower the next generation of students.</AnimatedText>
            </h1>
            <p className="mmc-about-lead">
              MapMyCareer360 charts a clear path — assessment, KCET &amp; PGCET predictors, and admission support.
            </p>
            <div className="mmc-about-hero-actions">
              <Link to="/register" className="mmc-about-btn mmc-about-btn--orange">
                Get Started <OutlineIcon name="arrow" size={16} />
              </Link>
              <Link to="/career-assessment" className="mmc-about-btn mmc-about-btn--ghost">
                <OutlineIcon name="play" size={16} />
                Take Assessment
              </Link>
            </div>
            <button type="button" className="mmc-about-scroll" onClick={scrollToStory}>
              <span>Scroll</span>
              <OutlineIcon name="arrow" size={14} />
            </button>
          </div>

          <div className="mmc-about-hero-visual">
            <div className="mmc-about-hero-frame">
              <img src="/images/welcome.jpg" alt="" loading="eager" />
              <span className="mmc-about-hero-chip mmc-about-hero-chip--orange">Since day one</span>
              <span className="mmc-about-hero-chip mmc-about-hero-chip--blue">Karnataka first</span>
            </div>
          </div>
        </div>
      </section>

      <StatsCounter />

      {/* Our story */}
      <section id="mmc-about-story" className="mmc-about-story">
        <div className="container mmc-about-story-grid">
          <div>
            <MotionReveal>
              <p className="mmc-section-eyebrow">Our story</p>
              <h2>
                <AnimatedText>Guidance beyond academics.</AnimatedText>
              </h2>
              <p>
                Students need direction, not guesswork. We stay with them from stream choice after 10th through college admission and placement prep.
              </p>
              <p>
                The work is one-on-one: career counselling, aptitude and psychometric assessment, stream and course selection, and college shortlisting. Each step uses the last one, so a student is not starting over at every form.
              </p>
            </MotionReveal>

            <ol className="mmc-about-timeline">
              {STORY_PHASES.map((item, i) => (
                <ScrollCard as="li" key={item.phase} index={i} className="mmc-about-timeline-item">
                  <span className="mmc-about-timeline-index">{String(i + 1).padStart(2, '0')}</span>
                  <div>
                    <em>{item.phase}</em>
                    <strong>{item.title}</strong>
                    <p>{item.text}</p>
                  </div>
                </ScrollCard>
              ))}
            </ol>
          </div>

          <div className="mmc-about-story-notes">
            {STORY_POINTS.map((item, i) => (
              <ScrollCard key={item.title} index={i} className="mmc-about-story-note">
                <strong>{item.title}</strong>
                <p>{item.text}</p>
              </ScrollCard>
            ))}
          </div>
        </div>
      </section>

      {/* Mission */}
      <section className="mmc-about-mv mmc-about-mv--mission" aria-labelledby="mmc-mission-heading">
        <div className="container mmc-about-mv-panel">
          <MotionReveal variant="left" className="mmc-about-mv-media">
            <img src="/images/mission.jpg" alt="" loading="lazy" />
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
            <img src="/images/vision.jpg" alt="" loading="lazy" />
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