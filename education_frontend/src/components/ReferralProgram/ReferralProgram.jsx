import React, { useEffect, useState } from 'react';
import api from '../../api/api.js';
import './ReferralProgram.css';

const inr = (n) => `₹${(Number(n) || 0).toLocaleString('en-IN')}`;
const fmtDate = (d) => (d ? new Date(d).toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' }) : '-');

const KIND_LABEL = {
  subscription: 'Subscription cashback',
  subscription_override: 'Level 0 bonus (20%)',
  admission: 'Admission commission',
};

/* ---------- Donut (pie) chart for trip milestones ---------- */
function TripDonut({ title, emoji, count, target, color, unit }) {
  const r = 52;
  const c = 2 * Math.PI * r;
  const pct = target > 0 ? Math.min(count / target, 1) : 0;
  const done = count >= target;
  const left = target - count;
  return (
    <div className={`mmc-rp-donut ${done ? 'is-done' : ''}`}>
      <svg viewBox="0 0 140 140" role="img" aria-label={`${title}: ${count} of ${target} ${unit}s`}>
        <circle cx="70" cy="70" r={r} fill="none" stroke="#e6eef6" strokeWidth="16" />
        {pct > 0 && (
          <circle
            cx="70" cy="70" r={r} fill="none" stroke={color} strokeWidth="16" strokeLinecap="round"
            strokeDasharray={`${c * pct} ${c}`} transform="rotate(-90 70 70)"
          />
        )}
        <text x="70" y="66" textAnchor="middle" className="mmc-rp-donut-num">{Math.min(count, target)}/{target}</text>
        <text x="70" y="86" textAnchor="middle" className="mmc-rp-donut-sub">{Math.round(pct * 100)}%</text>
      </svg>
      <h4>{emoji} {title}</h4>
      {done
        ? <span className="mmc-rp-pill is-ok">Eligible 🎉</span>
        : <span className="mmc-rp-pill">{left} more {unit}{left === 1 ? '' : 's'} to go</span>}
    </div>
  );
}

/* ---------- Video block ---------- */
function toEmbed(url) {
  if (!url) return null;
  const yt = url.match(/(?:youtube\.com\/(?:watch\?v=|embed\/|shorts\/)|youtu\.be\/)([\w-]{11})/i);
  if (yt) return { type: 'iframe', src: `https://www.youtube.com/embed/${yt[1]}` };
  const vm = url.match(/vimeo\.com\/(\d+)/i);
  if (vm) return { type: 'iframe', src: `https://player.vimeo.com/video/${vm[1]}` };
  if (/\.(mp4|webm|ogg)(\?.*)?$/i.test(url)) return { type: 'video', src: url };
  return { type: 'link', src: url };
}

function ReferralVideo({ settings }) {
  const embed = toEmbed(settings.videoUrl);
  return (
    <div className="card mmc-rp-card">
      <h3>{settings.videoTitle || 'How Refer & Earn works'}</h3>
      {settings.videoDescription ? <p className="mmc-rp-muted">{settings.videoDescription}</p> : null}
      <div className="mmc-rp-video">
        {!embed && <div className="mmc-rp-video-empty">🎬 Referral video will appear here soon.</div>}
        {embed?.type === 'iframe' && (
          <iframe src={embed.src} title="Referral video" allowFullScreen loading="lazy"
            allow="accelerometer; autoplay; clipboard-write; encrypted-media; picture-in-picture" />
        )}
        {embed?.type === 'video' && <video src={embed.src} controls preload="metadata" />}
        {embed?.type === 'link' && <a href={embed.src} target="_blank" rel="noreferrer" className="btn btn-primary">Watch the video →</a>}
      </div>
    </div>
  );
}

/* ---------- Tree node ---------- */
function Node({ n, tone }) {
  return (
    <div className={`mmc-rp-node tone-${tone} ${n.subscribed ? 'is-sub' : ''}`}>
      <span className="mmc-rp-node-level">Level {n.level}</span>
      <strong>{n.name}</strong>
      <div className="mmc-rp-node-tags">
        <span className={`mmc-rp-tag ${n.subscribed ? 'ok' : 'wait'}`}>{n.subscribed ? 'Subscribed' : 'Not subscribed yet'}</span>
        {n.admitted && <span className="mmc-rp-tag adm">Admitted</span>}
      </div>
      <small>{n.earned > 0 ? `You earned ${inr(n.earned)}` : `Joined ${fmtDate(n.joinedAt)}`}</small>
    </div>
  );
}

// Put the Privacy Policy page URL here (e.g. '/privacy-policy') once that page exists - it becomes a link automatically.
const PRIVACY_POLICY_URL = '';

function AgreementGate({ onAccepted }) {
  const [info, setInfo] = useState(null);
  const [agree, setAgree] = useState(false);
  const [privacy, setPrivacy] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [done, setDone] = useState(null);

  useEffect(() => { api.get('/referrals/agreement').then((r) => setInfo(r.data)).catch(() => setError('Could not load the terms. Please refresh.')); }, []);

  const submit = async () => {
    setBusy(true); setError('');
    try {
      const r = await api.post('/referrals/agreement', { agree: true, privacyConsent: true });
      setDone(r.data);
      window.setTimeout(onAccepted, 2200);
    } catch (e) { setError(e?.response?.data?.message || 'Could not save your agreement.'); }
    setBusy(false);
  };

  if (done) {
    return (
      <div className="card mmc-rp-card mmc-rp-agree">
        <h3>✅ Agreement accepted</h3>
        <p>{done.emailed ? `A copy of the agreement has been sent to ${done.email}.` : 'Your agreement is saved. We could not email the copy right now.'} Unlocking your affiliate programme...</p>
      </div>
    );
  }

  const t = info?.terms;
  const d = t?.declaration;
  return (
    <div className="card mmc-rp-card mmc-rp-agree">
      <h3>{t ? t.subtitle : 'Affiliate Program – Terms & Conditions'}</h3>
      <p className="mmc-rp-muted">Please read the terms and accept the declaration below before you start referring. You will receive a copy by email.</p>
      {!t ? <div className="loading-state">Loading terms...</div> : (
        <div className="mmc-rp-terms-doc">
          <p className="mmc-rp-terms-intro">{t.intro}</p>
          {t.sections.map((sec, i) => (
            <section key={sec.title}>
              <h4>{i + 1}. {sec.title}</h4>
              {sec.blocks.map((bl, j) => (bl.p
                ? <p key={j}>{bl.p}</p>
                : <ul key={j}>{bl.ul.map((x, k) => <li key={k}>{x}</li>)}</ul>))}
            </section>
          ))}
        </div>
      )}

      {d && (
        <div className="mmc-rp-declaration">
          <h4>{d.heading}</h4>
          <label className="mmc-rp-check">
            <input type="checkbox" checked={agree} onChange={(e) => setAgree(e.target.checked)} />
            <span>{d.terms}</span>
          </label>
          <label className="mmc-rp-check">
            <input type="checkbox" checked={privacy} onChange={(e) => setPrivacy(e.target.checked)} />
            <span>
              {PRIVACY_POLICY_URL
                ? <>I have read the <a href={PRIVACY_POLICY_URL} target="_blank" rel="noreferrer">Privacy Policy</a> and consent to the processing of my registration information for this program.</>
                : d.privacy}
            </span>
          </label>
        </div>
      )}
      {error && <div className="mmc-rp-err">{error}</div>}
      <button type="button" className="btn btn-primary" disabled={!agree || !privacy || busy || !info} onClick={submit}>
        {busy ? 'Saving...' : 'I Agree & Continue'}
      </button>
    </div>
  );
}

export default function ReferralProgram({ onGoToKyc, onAgreementAccepted }) {
  const [d, setD] = useState(null);
  const [err, setErr] = useState(false);
  const [needsAgreement, setNeedsAgreement] = useState(null);

  useEffect(() => {
    api.get('/referrals/agreement').then((r) => {
      setNeedsAgreement(!r.data.accepted);
      if (r.data.accepted) api.get('/referrals/network').then((res) => setD(res.data)).catch(() => setErr(true));
    }).catch(() => setErr(true));
  }, []);

  const afterAccept = () => {
    setNeedsAgreement(false);
    if (onAgreementAccepted) onAgreementAccepted();
    api.get('/referrals/network').then((res) => setD(res.data)).catch(() => setErr(true));
  };

  if (err) return <div className="empty-state">Could not load your referral network right now.</div>;
  if (needsAgreement) return <div className="mmc-rp"><AgreementGate onAccepted={afterAccept} /></div>;
  if (!d) return <div className="loading-state">Loading your referral network...</div>;

  const { me, settings, tree, levels, wallet, earnings, payouts, trips, bank } = d;
  const kycOk = bank.status === 'verified';

  return (
    <div className="mmc-rp">
      {/* How it works */}
      <div className="card mmc-rp-card mmc-rp-rules">
        <h3>How your rewards work</h3>
        <div className="mmc-rp-rules-grid">
          <div><b>1</b><p>You are <strong>Level {me.level}</strong>. Candidates you refer become Level {me.level + 1}.</p></div>
          <div><b>2</b><p>When a candidate you referred <strong>subscribes</strong>, you earn <strong>{inr(settings.directAmount)}</strong> cashback.</p></div>
          <div><b>3</b><p>When <em>they</em> refer someone who subscribes, <strong>they</strong> earn {inr(settings.directAmount)}
            {me.level === 0 ? <> and you earn a <strong>{settings.overridePercent}% bonus ({inr(settings.directAmount * settings.overridePercent / 100)})</strong>.</> : <>. The {settings.overridePercent}% bonus goes only to the Level 0 person.</>}</p></div>
          <div><b>4</b><p>From Level {settings.overrideLevel + 1} onwards, only the person who referred the candidate earns the cashback.</p></div>
        </div>
        <div className="mmc-rp-note">
          🎓 <strong>Admission commission:</strong> when a candidate you referred gets admission, you also earn a commission.
          Admission is confirmed and updated by our admin team — it will appear in your earnings automatically.
        </div>
      </div>

      {/* Wallet */}
      <div className="mmc-rp-wallet">
        <div className="mmc-rp-w total"><span>Total earned</span><strong>{inr(wallet.totalEarned)}</strong></div>
        <div className="mmc-rp-w avail"><span>Available to withdraw</span><strong>{inr(wallet.available)}</strong></div>
        <div className="mmc-rp-w proc"><span>Payout in progress</span><strong>{inr(wallet.processing)}</strong></div>
        <div className="mmc-rp-w paid"><span>Paid to bank</span><strong>{inr(wallet.paid)}</strong></div>
      </div>

      {/* Level dashboards */}
      <div className="card mmc-rp-card">
        <h3>Your level dashboards</h3>
        <div className="mmc-rp-levels">
          <div className="mmc-rp-level tone-0">
            <span className="mmc-rp-level-badge">Level {levels.self.level}</span>
            <h4>You</h4>
            <p className="mmc-rp-muted">{me.referredBy ? `Referred by ${me.referredBy}` : 'Top of your network'}</p>
            <div className="mmc-rp-level-big">{inr(wallet.totalEarned)}</div>
            <small>total earned</small>
          </div>
          <div className="mmc-rp-level tone-1">
            <span className="mmc-rp-level-badge">Level {levels.l1.level}</span>
            <h4>Your referrals</h4>
            <ul>
              <li><b>{levels.l1.joined}</b> joined</li>
              <li><b>{levels.l1.subscribed}</b> subscribed</li>
              <li><b>{levels.l1.admitted}</b> admitted</li>
            </ul>
            <div className="mmc-rp-level-big">{inr(levels.l1.earned)}</div>
            <small>cashback you earned</small>
          </div>
          <div className="mmc-rp-level tone-2">
            <span className="mmc-rp-level-badge">Level {levels.l2.level}</span>
            <h4>Their referrals</h4>
            <ul>
              <li><b>{levels.l2.joined}</b> joined</li>
              <li><b>{levels.l2.subscribed}</b> subscribed</li>
              <li><b>{levels.l2.admitted}</b> admitted</li>
            </ul>
            <div className="mmc-rp-level-big">{me.level === 0 ? inr(levels.l2.earned) : '—'}</div>
            <small>{me.level === 0 ? `${settings.overridePercent}% Level 0 bonus` : 'Level 0 bonus applies to the top person only'}</small>
          </div>
        </div>
      </div>

      {/* Visual flow */}
      <div className="card mmc-rp-card">
        <h3>Your referral flow</h3>
        <div className="mmc-rp-tree">
          <div className="mmc-rp-root"><Node n={{ name: 'You', level: me.level, subscribed: true, earned: 0, joinedAt: null }} tone="0" /></div>
          {tree.length === 0 ? (
            <div className="empty-state">No one has joined through your link yet. Share it to build your flow!</div>
          ) : (
            <ul className="mmc-rp-branches">
              {tree.map((c) => (
                <li key={c.id}>
                  <Node n={c} tone="1" />
                  {c.children.length > 0 && (
                    <ul>
                      {c.children.map((g) => <li key={g.id}><Node n={g} tone="2" /></li>)}
                    </ul>
                  )}
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>

      {/* Trips */}
      {/* Trips */}
<div className="card mmc-rp-card">
  <h3>Trip rewards</h3>
  <p className="mmc-rp-muted">
    Counts your direct referrals only. Resort trip counts subscriptions, International trip counts completed admissions.
  </p>
  <div className="mmc-rp-donuts">
    <TripDonut title="Resort trip" emoji="🏝️" unit="subscribed referral"
      count={trips.directSubscribed} target={trips.resortTarget} color="#f57c00" />
    <TripDonut title="International trip" emoji="✈️" unit="completed admission"
      count={trips.directAdmitted || 0} target={trips.internationalTarget} color="#0174cc" />
  </div>
</div>

      {/* Bank */}
      <div className="card mmc-rp-card">
        <h3>Bank account for cashback</h3>
        {bank.status === 'not_submitted' ? (
          <p className="mmc-rp-muted">Add your bank account so your cashback can be transferred to you (NEFT / IMPS).</p>
        ) : (
          <div className="mmc-rp-bank">
            <div><span>Account holder</span><strong>{bank.accountHolderName}</strong></div>
            <div><span>Bank</span><strong>{bank.bankName}</strong></div>
            <div><span>Account no.</span><strong>{bank.accountMasked}</strong></div>
            <div><span>IFSC</span><strong>{bank.ifsc}</strong></div>
            {bank.upiId ? <div><span>UPI</span><strong>{bank.upiId}</strong></div> : null}
            <div><span>Status</span><strong className={kycOk ? 'ok' : 'wait'}>{kycOk ? 'Verified — payouts enabled' : bank.status === 'rejected' ? 'Rejected — please update' : 'Under review'}</strong></div>
          </div>
        )}
        <button type="button" className="btn btn-secondary" onClick={onGoToKyc}>
          {bank.status === 'not_submitted' ? 'Add bank account' : 'Update bank details'}
        </button>
      </div>

      {/* Earnings table */}
      <div className="card mmc-rp-card">
        <h3>Cashback received</h3>
        {earnings.length === 0 ? <div className="empty-state">Your cashback will show up here once a referred candidate subscribes.</div> : (
          <div className="table-wrap">
            <table>
              <thead><tr><th>Date</th><th>From</th><th>Type</th><th>Level</th><th>Amount</th><th>Status</th></tr></thead>
              <tbody>
                {earnings.map((e) => (
                  <tr key={e.id}>
                    <td>{fmtDate(e.createdAt)}</td><td>{e.from}</td><td>{KIND_LABEL[e.kind] || e.kind}</td>
                    <td>{e.level}</td><td><strong>{inr(e.amount)}</strong></td>
                    <td><span className={`badge ${e.status === 'paid' ? 'badge-safe' : 'badge-moderate'}`}>{e.status === 'approved' ? 'available' : e.status}</span></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
        {payouts.length > 0 && (
          <>
            <h4 className="mmc-rp-sub">Bank transfers</h4>
            <div className="table-wrap">
              <table>
                <thead><tr><th>Date</th><th>Amount</th><th>Mode</th><th>Status</th><th>UTR</th></tr></thead>
                <tbody>
                  {payouts.map((p) => (
                    <tr key={p.id}><td>{fmtDate(p.createdAt)}</td><td>{inr(p.amount)}</td><td>{p.mode}</td>
                      <td><span className={`badge ${p.status === 'processed' ? 'badge-safe' : 'badge-moderate'}`}>{p.status}</span></td><td>{p.utr || '-'}</td></tr>
                  ))}
                </tbody>
              </table>
            </div>
          </>
        )}
      </div>

      <ReferralVideo settings={settings} />
    </div>
  );
}
