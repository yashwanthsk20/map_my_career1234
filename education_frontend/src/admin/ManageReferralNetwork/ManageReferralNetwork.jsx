import React, { useCallback, useEffect, useState } from 'react';
import api from '../../api/api.js';
import AdminPagination from '../AdminPagination.jsx';
import '../AdminCommon.css';
import './ManageReferralNetwork.css';

const inr = (n) => `₹${(Number(n) || 0).toLocaleString('en-IN')}`;
const fmt = (d) => (d ? new Date(d).toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' }) : '-');
const errMsg = (e) => e?.response?.data?.message || e?.message || 'Something went wrong';

// Razorpay payouts are switched OFF for now (client will enable them in future).
const SHOW_RAZORPAY_PAYOUTS = false;

const TABS = [
  { id: 'payouts', label: '💸 Pending Cashback' },
  { id: 'admissions', label: '🎓 Admissions' },
  { id: 'earnings', label: '📒 All Earnings' },
  { id: 'settings', label: '⚙️ Rules & Video' },
];

const STAGES = [
  { id: 'application_done', label: 'Application done' },
  { id: 'ninety_done', label: '90% done' },
  { id: 'admitted', label: 'Admission completed' },
];
const stageLabel = (id) => (STAGES.find((s) => s.id === id) || { label: 'Not started' }).label;
const NEXT_STAGE = { none: 'application_done', application_done: 'ninety_done', ninety_done: 'admitted' };
const NEXT_BTN = { none: 'Application done', application_done: '90% done', ninety_done: 'Admission completed' };

/* ============ Payouts ============ */
function PayoutsTab() {
  const [ov, setOv] = useState(null);
  const [hist, setHist] = useState([]);
  const [pg, setPg] = useState(null);
  const [page, setPage] = useState(1);
  const [mode, setMode] = useState({});
  const [busy, setBusy] = useState('');
  const [msg, setMsg] = useState(null);

  const load = useCallback(() => {
    api.get('/admin/referral-network/overview').then((r) => setOv(r.data)).catch((e) => setMsg({ bad: true, t: errMsg(e) }));
    api.get('/admin/referral-network/payouts', { params: { page, limit: 10 } })
      .then((r) => { setHist(r.data.payouts); setPg(r.data.pagination); }).catch(() => {});
  }, [page]);
  useEffect(() => { load(); }, [load]);

  const pay = async (row) => {
    const m = mode[row.studentId] || 'IMPS';
    if (!window.confirm(`Send ${inr(row.amount)} to ${row.name} via ${m} using Razorpay?`)) return;
    setBusy(row.studentId); setMsg(null);
    try {
      const r = await api.post('/admin/referral-network/payouts', { studentId: row.studentId, mode: m });
      setMsg({ t: `Payout created - Razorpay status: ${r.data.payout.rzpStatus || r.data.payout.status}` });
      load();
    } catch (e) { setMsg({ bad: true, t: errMsg(e) }); }
    setBusy('');
  };
  const sync = async (id) => {
    setBusy(id);
    try { await api.post(`/admin/referral-network/payouts/${id}/sync`); load(); }
    catch (e) { setMsg({ bad: true, t: errMsg(e) }); }
    setBusy('');
  };

  if (!ov) return <div className="loading-state">Loading...</div>;
  return (
    <>
      {SHOW_RAZORPAY_PAYOUTS && !ov.razorpayXConfigured && (
        <div className="mmc-rn-alert">RazorpayX is not configured. Add <code>RAZORPAYX_ACCOUNT_NUMBER</code> (and <code>RAZORPAY_WEBHOOK_SECRET</code>) to the backend .env to enable payouts.</div>
      )}
      {msg && <div className={`mmc-rn-alert ${msg.bad ? 'bad' : 'good'}`}>{msg.t}</div>}

      <div className="mmc-rn-stats">
        <div><span>Pending to pay</span><strong>{inr(ov.totals.pending)}</strong></div>
        <div><span>Payout in progress</span><strong>{inr(ov.totals.processing)}</strong></div>
        <div><span>Paid so far</span><strong>{inr(ov.totals.paid)}</strong></div>
        <div><span>Referred candidates</span><strong>{ov.referredCount}</strong></div>
        <div><span>Admitted</span><strong>{ov.admittedCount}</strong></div>
      </div>

      <div className="card">
        <h3 className="mmc-rn-h">Students with cashback pending</h3>
        {ov.payable.length === 0 ? <div className="empty-state">Nothing to pay right now.</div> : (
          <div className="table-wrap">
            <table>
              <thead><tr><th>Student</th><th>Amount</th><th>Bank account</th><th>KYC</th>{SHOW_RAZORPAY_PAYOUTS && <><th>Mode</th><th /></>}</tr></thead>
              <tbody>
                {ov.payable.map((r) => {
                  const ok = r.kycStatus === 'verified';
                  return (
                    <tr key={r.studentId}>
                      <td><strong>{r.name}</strong><br /><small>{r.email}</small></td>
                      <td><strong>{inr(r.amount)}</strong><br /><small>{r.count} reward(s)</small></td>
                      <td>{r.bankName ? <>{r.bankName}<br /><small>{r.accountMasked} · {r.ifsc}</small></> : '-'}</td>
                      <td><span className={`badge ${ok ? 'badge-safe' : 'badge-moderate'}`}>{r.kycStatus.replace('_', ' ')}</span></td>
                      {SHOW_RAZORPAY_PAYOUTS && (
                        <>
                          <td>
                            <select value={mode[r.studentId] || 'IMPS'} onChange={(e) => setMode({ ...mode, [r.studentId]: e.target.value })}>
                              <option>IMPS</option><option>NEFT</option>{r.hasUpi && <option>UPI</option>}
                            </select>
                          </td>
                          <td><button className="btn btn-primary" disabled={!ok || !ov.razorpayXConfigured || busy === r.studentId} onClick={() => pay(r)}>
                            {busy === r.studentId ? 'Paying...' : 'Pay via Razorpay'}</button></td>
                        </>
                      )}
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {SHOW_RAZORPAY_PAYOUTS && (
        <div className="card">
          <h3 className="mmc-rn-h">Payout history</h3>
          {hist.length === 0 ? <div className="empty-state">No payouts yet.</div> : (
            <div className="table-wrap">
              <table>
                <thead><tr><th>Date</th><th>Student</th><th>Amount</th><th>Mode</th><th>Status</th><th>UTR</th><th /></tr></thead>
                <tbody>
                  {hist.map((p) => (
                    <tr key={p._id}>
                      <td>{fmt(p.createdAt)}</td><td>{p.student?.fullName}</td><td>{inr(p.amount)}</td><td>{p.mode}</td>
                      <td><span className={`badge ${p.status === 'processed' ? 'badge-safe' : 'badge-moderate'}`}>{p.status}</span>
                        {p.failureReason ? <><br /><small>{p.failureReason}</small></> : null}</td>
                      <td>{p.utr || '-'}</td>
                      <td>{p.status === 'processing' && <button className="btn btn-outline" disabled={busy === p._id} onClick={() => sync(p._id)}>Check status</button>}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
          <AdminPagination pagination={pg} onPageChange={setPage} />
        </div>
      )}
    </>
  );
}

/* ============ Admissions (staged + category commission) ============ */
function AdmissionsTab() {
  const [rows, setRows] = useState([]);
  const [pg, setPg] = useState(null);
  const [page, setPage] = useState(1);
  const [search, setSearch] = useState('');
  const [filter, setFilter] = useState('');
  const [settings, setSettings] = useState({});
  const [edit, setEdit] = useState(null);
  const [collegeQ, setCollegeQ] = useState('');
  const [collegeResults, setCollegeResults] = useState([]);
  const [msg, setMsg] = useState(null);
  const [saving, setSaving] = useState(false);

  const commissionFor = useCallback((cat) => (
    Number(settings[`categoryCommission${cat}`]) || Number(settings.admissionCommission) || 0
  ), [settings]);

  const load = useCallback(() => {
    api.get('/admin/referral-network/candidates', { params: { page, limit: 15, search: search || undefined, admission: filter || undefined } })
      .then((r) => { setRows(r.data.candidates); setPg(r.data.pagination); }).catch((e) => setMsg({ bad: true, t: errMsg(e) }));
  }, [page, search, filter]);
  useEffect(() => { load(); }, [load]);
  useEffect(() => { api.get('/admin/referral-network/settings').then((r) => setSettings(r.data.settings)).catch(() => {}); }, []);

  // college search inside the modal
  useEffect(() => {
    if (!edit) return undefined;
    const t = setTimeout(() => {
      api.get('/colleges', { params: { search: collegeQ || undefined, limit: 15 } })
        .then((r) => setCollegeResults(r.data.colleges || [])).catch(() => {});
    }, 300);
    return () => clearTimeout(t);
  }, [collegeQ, edit]);

  const openEdit = (s, stageOverride) => {
    const a = s.admission || {};
    const stage = stageOverride || (a.status && a.status !== 'none' ? a.status : 'application_done');
    const cat = a.collegeCategory || 0;
    setCollegeQ('');
    setEdit({
      id: s._id, name: s.fullName, stage,
      collegeId: a.collegeId || '', college: a.college || '', collegeCategory: cat,
      course: a.course || '',
      commissionAmount: a.status === 'admitted' ? a.commissionAmount : commissionFor(cat),
      note: a.note || '',
    });
  };

  const pickCollege = (c) => {
    const cat = c.category || 0;
    setEdit((e) => ({ ...e, collegeId: c._id, college: c.name, collegeCategory: cat, commissionAmount: commissionFor(cat) }));
  };
  const changeCategory = (cat) => {
    setEdit((e) => ({ ...e, collegeCategory: cat, commissionAmount: commissionFor(cat) }));
  };

  const send = async (id, payload) => {
    setMsg(null);
    try {
      const r = await api.put(`/admin/referral-network/admission/${id}`, payload);
      setMsg({ t: r.data.message });
      return true;
    } catch (e) {
      setMsg({ bad: true, t: errMsg(e) });
      return false;
    }
  };

  const save = async () => {
    setSaving(true);
    const payload = {
      stage: edit.stage, collegeId: edit.collegeId || '', college: edit.college,
      collegeCategory: edit.collegeCategory || 0, course: edit.course, note: edit.note,
    };
    if (edit.stage === 'admitted') payload.commissionAmount = edit.commissionAmount;
    const ok = await send(edit.id, payload);
    setSaving(false);
    if (ok) { setEdit(null); load(); }
  };

  const nextStage = async (s) => {
    const a = s.admission || {};
    const cur = a.status || 'none';
    const next = NEXT_STAGE[cur];
    if (!next) return;
    if (next === 'admitted') { openEdit(s, 'admitted'); return; }
    const ok = await send(s._id, {
      stage: next, collegeId: a.collegeId || '', college: a.college || '', course: a.course || '',
      collegeCategory: a.collegeCategory || 0, note: a.note || '',
    });
    if (ok) load();
  };

  const reset = async (s) => {
    if (!window.confirm(`Reset admission progress for ${s.fullName}? Any unpaid commission will be cancelled.`)) return;
    const ok = await send(s._id, { stage: 'none' });
    if (ok) load();
  };

  return (
    <>
      <p className="mmc-rn-help">
        Move a referred candidate through <strong>Application done → 90% done → Admission completed</strong>.
        The candidate sees this progress. The commission is credited to the referrer only when the admission is <strong>completed</strong>,
        and is pre-filled from the college&apos;s category (set in <em>Rules &amp; Video</em>).
      </p>
      {msg && <div className={`mmc-rn-alert ${msg.bad ? 'bad' : 'good'}`}>{msg.t}</div>}
      <div className="mmc-admin-toolbar">
        <input placeholder="Search name / email / phone" value={search} onChange={(e) => { setSearch(e.target.value); setPage(1); }} />
        <select value={filter} onChange={(e) => { setFilter(e.target.value); setPage(1); }}>
          <option value="">All referred candidates</option>
          <option value="not_admitted">Not admitted (all in progress)</option>
          <option value="application_done">Application done</option>
          <option value="ninety_done">90% done</option>
          <option value="admitted">Admission completed</option>
        </select>
      </div>
      <div className="card">
        {rows.length === 0 ? <div className="empty-state">No referred candidates found.</div> : (
          <div className="table-wrap">
            <table>
              <thead><tr><th>Candidate</th><th>Referred by</th><th>Subscribed</th><th>Admission progress</th><th>College</th><th>Commission</th><th /></tr></thead>
              <tbody>
                {rows.map((s) => {
                  const a = s.admission || {};
                  const st = a.status || 'none';
                  const done = st === 'admitted';
                  return (
                    <tr key={s._id}>
                      <td><strong>{s.fullName}</strong><br /><small>{s.email}</small></td>
                      <td>{s.referrerName}</td>
                      <td><span className={`badge ${s.subscribed ? 'badge-safe' : 'badge-moderate'}`}>{s.subscribed ? 'Yes' : 'No'}</span></td>
                      <td><span className={`badge ${done ? 'badge-safe' : 'badge-moderate'}`}>{stageLabel(st)}</span></td>
                      <td>
                        {a.college ? <>{a.college}{a.course ? <><br /><small>{a.course}</small></> : null}</> : '-'}
                        {a.collegeCategory ? <><br /><small>Category {a.collegeCategory}</small></> : null}
                      </td>
                      <td>{done ? inr(a.commissionAmount) : '-'}</td>
                      <td>
                        {NEXT_STAGE[st] && <button className="btn btn-primary" onClick={() => nextStage(s)}>{NEXT_BTN[st]}</button>}{' '}
                        {st !== 'none' && <button className="btn btn-outline" onClick={() => openEdit(s)}>Edit</button>}{' '}
                        {st !== 'none' && <button className="btn btn-outline" onClick={() => reset(s)}>Reset</button>}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
        <AdminPagination pagination={pg} onPageChange={setPage} />
      </div>

      {edit && (
        <div className="mmc-rn-modal" onClick={() => setEdit(null)}>
          <div className="mmc-rn-modal-box" onClick={(e) => e.stopPropagation()}>
            <h3>Admission - {edit.name}</h3>

            <label>Stage
              <select value={edit.stage} onChange={(e) => setEdit({ ...edit, stage: e.target.value })}>
                {STAGES.map((s) => <option key={s.id} value={s.id}>{s.label}</option>)}
              </select>
            </label>

            <label>Find college
              <input placeholder="Type a college name to search" value={collegeQ} onChange={(e) => setCollegeQ(e.target.value)} />
            </label>
            <label>Select college
              <select value={edit.collegeId} onChange={(e) => {
                const c = collegeResults.find((x) => x._id === e.target.value);
                if (c) pickCollege(c);
              }}>
                <option value="">{edit.college ? `Current: ${edit.college}` : 'Choose from the search results'}</option>
                {collegeResults.map((c) => (
                  <option key={c._id} value={c._id}>{c.name}{c.category ? ` (Category ${c.category})` : ' (no category)'}</option>
                ))}
              </select>
            </label>
            <label>College category
              <select value={edit.collegeCategory || 0} onChange={(e) => changeCategory(Number(e.target.value))}>
                <option value={0}>Not set</option>
                <option value={1}>Category 1</option>
                <option value={2}>Category 2</option>
                <option value={3}>Category 3</option>
                <option value={4}>Category 4</option>
              </select>
            </label>
            <label>Course<input value={edit.course} onChange={(e) => setEdit({ ...edit, course: e.target.value })} /></label>

            {edit.stage === 'admitted' && (
              <label>Commission to referrer (₹)
                <input type="number" min="0" value={edit.commissionAmount} onChange={(e) => setEdit({ ...edit, commissionAmount: e.target.value })} />
              </label>
            )}
            <label>Note (optional)<input value={edit.note} onChange={(e) => setEdit({ ...edit, note: e.target.value })} /></label>

            {edit.stage === 'admitted' && (
              <small className="mmc-rn-help">Commission is credited once, when you save with &quot;Admission completed&quot;. It is pre-filled from the category and you can change it.</small>
            )}
            <div className="mmc-rn-modal-actions">
              <button className="btn btn-outline" onClick={() => setEdit(null)}>Cancel</button>
              <button className="btn btn-primary" disabled={saving} onClick={save}>{saving ? 'Saving...' : 'Save'}</button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}

/* ============ All earnings ============ */
function EarningsTab() {
  const [rows, setRows] = useState([]);
  const [pg, setPg] = useState(null);
  const [page, setPage] = useState(1);
  const [kind, setKind] = useState('');
  const [status, setStatus] = useState('');
  useEffect(() => {
    api.get('/admin/referral-network/earnings', { params: { page, limit: 20, kind: kind || undefined, status: status || undefined } })
      .then((r) => { setRows(r.data.earnings); setPg(r.data.pagination); }).catch(() => {});
  }, [page, kind, status]);
  const KIND = { subscription: 'Subscription cashback', subscription_override: 'Level 0 bonus', admission: 'Admission commission' };
  return (
    <>
      <div className="mmc-admin-toolbar">
        <select value={kind} onChange={(e) => { setKind(e.target.value); setPage(1); }}>
          <option value="">All types</option><option value="subscription">Subscription cashback</option>
          <option value="subscription_override">Level 0 bonus</option><option value="admission">Admission commission</option>
        </select>
        <select value={status} onChange={(e) => { setStatus(e.target.value); setPage(1); }}>
          <option value="">All status</option><option value="approved">Available</option><option value="processing">Processing</option>
          <option value="paid">Paid</option><option value="cancelled">Cancelled</option>
        </select>
      </div>
      <div className="card">
        {rows.length === 0 ? <div className="empty-state">No earnings yet.</div> : (
          <div className="table-wrap">
            <table>
              <thead><tr><th>Date</th><th>Earned by</th><th>Because of</th><th>Type</th><th>Level</th><th>Amount</th><th>Status</th></tr></thead>
              <tbody>
                {rows.map((e) => (
                  <tr key={e._id}><td>{fmt(e.createdAt)}</td><td>{e.beneficiary?.fullName}</td><td>{e.sourceStudent?.fullName}</td>
                    <td>{KIND[e.kind]}</td><td>{e.level}</td><td>{inr(e.amount)}</td>
                    <td><span className={`badge ${e.status === 'paid' ? 'badge-safe' : 'badge-moderate'}`}>{e.status}</span></td></tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
        <AdminPagination pagination={pg} onPageChange={setPage} />
      </div>
    </>
  );
}

/* ============ Settings ============ */
function SettingsTab() {
  const [f, setF] = useState(null);
  const [msg, setMsg] = useState(null);
  useEffect(() => { api.get('/admin/referral-network/settings').then((r) => setF(r.data.settings)); }, []);
  if (!f) return <div className="loading-state">Loading...</div>;
  const set = (k) => (e) => setF({ ...f, [k]: e.target.value });
  const save = async () => {
    setMsg(null);
    try {
      const body = { ...f }; delete body._id; delete body.__v; delete body.key; delete body.createdAt; delete body.updatedAt;
      const r = await api.put('/admin/referral-network/settings', body);
      setF(r.data.settings); setMsg({ t: 'Saved.' });
    } catch (e) { setMsg({ bad: true, t: errMsg(e) }); }
  };
  return (
    <div className="card mmc-rn-form">
      {msg && <div className={`mmc-rn-alert ${msg.bad ? 'bad' : 'good'}`}>{msg.t}</div>}
      <h3 className="mmc-rn-h">Admission commission by college category</h3>
      <div className="mmc-rn-grid">
        <label>Category 1 college (₹)<input type="number" min="0" value={f.categoryCommission1 ?? 0} onChange={set('categoryCommission1')} /></label>
        <label>Category 2 college (₹)<input type="number" min="0" value={f.categoryCommission2 ?? 0} onChange={set('categoryCommission2')} /></label>
        <label>Category 3 college (₹)<input type="number" min="0" value={f.categoryCommission3 ?? 0} onChange={set('categoryCommission3')} /></label>
        <label>Category 4 college (₹)<input type="number" min="0" value={f.categoryCommission4 ?? 0} onChange={set('categoryCommission4')} /></label>
        <label>Fallback commission if category not set (₹)<input type="number" min="0" value={f.admissionCommission} onChange={set('admissionCommission')} /></label>
      </div>
      <p className="mmc-rn-help">Set each college&apos;s category in <strong>Colleges</strong>. The amount is pre-filled when you complete an admission, and you can still change it per candidate.</p>

      <h3 className="mmc-rn-h">Cashback rules</h3>
      <div className="mmc-rn-grid">
        <label>Cashback per subscribed referral (₹)<input type="number" min="0" value={f.directAmount} onChange={set('directAmount')} /></label>
        <label>Level 0 bonus (% of that cashback)<input type="number" min="0" max="100" value={f.overridePercent} onChange={set('overridePercent')} /></label>
        <label>Bonus applies when subscriber is at level<input type="number" min="1" value={f.overrideLevel} onChange={set('overrideLevel')} /></label>
        <label>Resort trip - subscribed referrals needed<input type="number" min="1" value={f.resortTarget} onChange={set('resortTarget')} /></label>
        <label>International trip - subscribed referrals needed<input type="number" min="1" value={f.internationalTarget} onChange={set('internationalTarget')} /></label>
        <label>Minimum payout (₹)<input type="number" min="1" value={f.minPayout} onChange={set('minPayout')} /></label>
      </div>
      <p className="mmc-rn-help">Rule changes apply to <strong>new</strong> rewards only; cashback already credited is not changed.</p>
      <h3 className="mmc-rn-h">Referral video</h3>
      <div className="mmc-rn-grid one">
        <label>Video link (YouTube, Vimeo or direct .mp4)<input placeholder="https://www.youtube.com/watch?v=..." value={f.videoUrl} onChange={set('videoUrl')} /></label>
        <label>Video title<input value={f.videoTitle} onChange={set('videoTitle')} /></label>
        <label>Short description<input value={f.videoDescription} onChange={set('videoDescription')} /></label>
      </div>
      <button className="btn btn-primary" onClick={save}>Save settings</button>
    </div>
  );
}

export default function ManageReferralNetwork() {
  const [tab, setTab] = useState('payouts');
  return (
    <div>
      <div className="mmc-admin-page-header">
        <div>
          <h1>Referral Levels &amp; Payouts</h1>
          <p>Multi-level cashback, category-wise admission commission and trip milestones.</p>
        </div>
      </div>
      <div className="mmc-rn-tabs">
        {TABS.map((t) => <button key={t.id} className={tab === t.id ? 'active' : ''} onClick={() => setTab(t.id)}>{t.label}</button>)}
      </div>
      {tab === 'payouts' && <PayoutsTab />}
      {tab === 'admissions' && <AdmissionsTab />}
      {tab === 'earnings' && <EarningsTab />}
      {tab === 'settings' && <SettingsTab />}
    </div>
  );
}