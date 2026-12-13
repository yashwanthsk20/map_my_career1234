import React, { useState } from 'react';
import MotionReveal from '../../motion/MotionReveal.jsx';
import ScrollCard from '../../motion/ScrollCard.jsx';
import AnimatedText from '../../motion/AnimatedText.jsx';
import OutlineIcon from '../../components/icons/OutlineIcon.jsx';
import { TEAM } from './aboutContent.js';

// match by initials used in TEAM (RM, RK, RG)
const PHOTOS = {
  RM: '/images/rajeev.png',
  RK: '/images/raksith.png',
  RG: '/images/raghu.png',
};

function PersonMark({ member }) {
  const [failed, setFailed] = useState(false);
  const src = PHOTOS[member.initials];

  return (
    <div className={`mmc-about-person-mark mmc-about-person-mark--${member.tone}`}>
      {src && !failed ? (
        <img src={src} alt={member.name} loading="lazy" onError={() => setFailed(true)} />
      ) : (
        member.initials
      )}
    </div>
  );
}

export default function AboutTeam() {
  return (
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
  );
}