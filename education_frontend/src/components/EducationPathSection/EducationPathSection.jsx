import React from 'react';
import './EducationPathSection.css';

export default function EducationPathSection({ report }) {
  const ns = report?.result?.nextStep;
  if (!ns) return null; // older reports taken before this feature

  return (
    <section className="mmc-ep">
      <span className="mmc-ep-chip">{ns.label}</span>
      <h2 className="mmc-ep-title">Your Best Path Forward</h2>
      <p className="mmc-ep-headline">{ns.headline}</p>

      {ns.bestPath && (
        <div className="mmc-ep-best">
          <span className="mmc-ep-best-tag">★ Best match{ns.topField ? ` · ${ns.topField}` : ''}</span>
          <h3>{ns.bestPath.title}</h3>
          <p>{ns.bestPath.detail}</p>
        </div>
      )}

      {ns.otherOptions?.length > 0 && (
        <>
          <h4 className="mmc-ep-sub">Other good options in this field</h4>
          <div className="mmc-ep-grid">
            {ns.otherOptions.map((o) => (
              <div className="mmc-ep-card" key={o.title}>
                <strong>{o.title}</strong>
                <p>{o.detail}</p>
              </div>
            ))}
          </div>
        </>
      )}

      {ns.alternateOptions?.length > 0 && (
        <>
          <h4 className="mmc-ep-sub">Also worth exploring: {ns.alternateField}</h4>
          <div className="mmc-ep-grid">
            {ns.alternateOptions.map((o) => (
              <div className="mmc-ep-card mmc-ep-card--alt" key={o.title}>
                <strong>{o.title}</strong>
                <p>{o.detail}</p>
              </div>
            ))}
          </div>
        </>
      )}

      {(ns.futureCareers?.length > 0 || ns.growth) && (
        <div className="mmc-ep-future">
          <h4 className="mmc-ep-sub">Where this can take you</h4>
          {ns.futureCareers?.length > 0 && (
            <ul>
              {ns.futureCareers.map((c) => (
                <li key={c.name}><strong>{c.name}</strong>{c.blurb ? ` – ${c.blurb}` : ''}</li>
              ))}
            </ul>
          )}
          {ns.growth && <p><strong>Growth outlook:</strong> {ns.growth}</p>}
          {ns.workStyle && <p><strong>Work style:</strong> {ns.workStyle}</p>}
        </div>
      )}
    </section>
  );
}