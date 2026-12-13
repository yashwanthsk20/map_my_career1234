import React, { useCallback, useEffect, useState } from 'react';
import api from '../../api/api.js';
import AdminPagination from '../AdminPagination.jsx';
import '../AdminCommon.css';
import './ManageReferralNetwork.css';

const inr = (n) => `₹${(Number(n) || 0).toLocaleString('en-IN')}`;
const fmt = (d) => (d ? new Date(d).toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' }) : '-');
const errMsg = (e) => e?.response?.data?.message || e?.message || 'Something went wrong';

// Razorpay payouts are switched OFF for now (client will enable them in future).
// All the Razorpay code below is kept - set this to true AND re-enable the commented-out routes in backend/server.js.
const SHOW_RAZORPAY_PAYOUTS = false;

const TABS = [
  { id: 'payouts', label: '💸 Pending Cashback' },
  { id: 'admissions', label: '🎓 Admissions' },
  { id: 'earnings', label: '📒 All Earnings' },
  { id: 'settings', label: '⚙️ Rules & Video' },
];

/* ============ Payouts (Razorpay NEFT / IMPS / UPI) ============ */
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

/* ============ Admissions ============ */
function AdmissionsTab() {
  const [rows, setRows] = useState([]);
  const [pg, setPg] = useState(null);
  const [page, setPage] = useState(1);
  const [search, setSearch] = useState('');
  const [filter, setFilter] = useState('');
  const [edit, setEdit] = useState(null);
  const [defaultCommission, setDefaultCommission] = useState(0);
  const [msg, setMsg] = useState(null);
  const [saving, setSaving] = useState(false);

  const load = useCallback(() => {
    api.get('/admin/referral-network/candidates', { params: { page, limit: 15, search: search || undefined, admission: filter || undefined } })
      .then((r) => { setRows(r.data.candidates); setPg(r.data.pagination); }).catch((e) => setMsg({ bad: true, t: errMsg(e) }));
  }, [page, search, filter]);
  useEffect(() => { load(); }, [load]);
  useEffect(() => { api.get('/admin/referral-network/settings').then((r) => setDefaultCommission(r.data.settings.admissionCommission)).catch(() => {}); }, []);

  const openEdit = (s) => setEdit({
    id: s._id, name: s.fullName, college: s.admission?.college || '', course: s.admission?.course || '',
    commissionAmount: s.admission?.status === 'admitted' ? s.admission.commissionAmount : defaultCommission, note: s.admission?.note || '',
    admitted: s.admission?.status === 'admitted',
  });
  const save = async () => {
    setSaving(true); setMsg(null);
    try {
      const r = await api.put(`/admin/referral-network/admission/${edit.id}`, { admitted: true, ...edit });
      setMsg({ t: r.data.message }); setEdit(null); load();
    } catch (e) { setMsg({ bad: true, t: errMsg(e) }); }
    setSaving(false);
  };
  const revert = async (s) => {
    if (!window.confirm(`Revert admission for ${s.fullName}? The commission will be cancelled.`)) return;
    try { const r = await api.put(`/admin/referral-network/admission/${s._id}`, { admitted: false }); setMsg({ t: r.data.message }); load(); }
    catch (e) { setMsg({ bad: true, t: errMsg(e) }); }
  };

  return (
    <>
      <p className="mmc-rn-help">Mark a referred candidate as <strong>Admitted</strong> once their admission is confirmed. The commission is credited to the person who referred them and shows in their Refer &amp; Earn menu.</p>
      {msg && <div className={`mmc-rn-alert ${msg.bad ? 'bad' : 'good'}`}>{msg.t}</div>}
      <div className="mmc-admin-toolbar">
        <input placeholder="Search name / email / phone" value={search} onChange={(e) => { setSearch(e.target.value); setPage(1); }} />
        <select value={filter} onChange={(e) => { setFilter(e.target.value); setPage(1); }}>
          <option value="">All referred candidates</option><option value="not_admitted">Not admitted</option><option value="admitted">Admitted</option>
        </select>
      </div>
      <div className="card">
        {rows.length === 0 ? <div className="empty-state">No referred candidates found.</div> : (
          <div className="table-wrap">
            <table>
              <thead><tr><th>Candidate</th><th>Referred by</th><th>Subscribed</th><th>Admission</th><th>Commission</th><th /></tr></thead>
              <tbody>
                {rows.map((s) => {
                  const adm = s.admission?.status === 'admitted';
                  return (
                    <tr key={s._id}>
                      <td><strong>{s.fullName}</strong><br /><small>{s.email}</small></td>
                      <td>{s.referrerName}</td>
                      <td><span className={`badge ${s.subscribed ? 'badge-safe' : 'badge-moderate'}`}>{s.subscribed ? 'Yes' : 'No'}</span></td>
                      <td>{adm ? <><span className="badge badge-safe">Admitted</span><br /><small>{s.admission.college} {s.admission.course ? `· ${s.admission.course}` : ''}</small></> : <span className="badge badge-moderate">Not yet</span>}</td>
                      <td>{adm ? inr(s.admission.commissionAmount) : '-'}</td>
                      <td>
                        <button className="btn btn-primary" onClick={() => openEdit(s)}>{adm ? 'Edit' : 'Mark admitted'}</button>{' '}
                        {adm && <button className="btn btn-outline" onClick={() => revert(s)}>Revert</button>}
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
            <label>College<input value={edit.college} onChange={(e) => setEdit({ ...edit, college: e.target.value })} /></label>
            <label>Course<input value={edit.course} onChange={(e) => setEdit({ ...edit, course: e.target.value })} /></label>
            <label>Commission to referrer (₹)<input type="number" min="0" value={edit.commissionAmount} onChange={(e) => setEdit({ ...edit, commissionAmount: e.target.value })} /></label>
            <label>Note (optional)<input value={edit.note} onChange={(e) => setEdit({ ...edit, note: e.target.value })} /></label>
            {edit.admitted && <small className="mmc-rn-help">Commission is only credited once. Changing the amount on an already-credited admission will not change what the referrer received.</small>}
            <div className="mmc-rn-modal-actions">
              <button className="btn btn-outline" onClick={() => setEdit(null)}>Cancel</button>
              <button className="btn btn-primary" disabled={saving} onClick={save}>{saving ? 'Saving...' : 'Save admission'}</button>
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
      <h3 className="mmc-rn-h">Cashback rules</h3>
      <div className="mmc-rn-grid">
        <label>Cashback per subscribed referral (₹)<input type="number" min="0" value={f.directAmount} onChange={set('directAmount')} /></label>
        <label>Level 0 bonus (% of that cashback)<input type="number" min="0" max="100" value={f.overridePercent} onChange={set('overridePercent')} /></label>
        <label>Bonus applies when subscriber is at level<input type="number" min="1" value={f.overrideLevel} onChange={set('overrideLevel')} /></label>
        <label>Default admission commission (₹)<input type="number" min="0" value={f.admissionCommission} onChange={set('admissionCommission')} /></label>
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
          <p>Multi-level cashback, admission commission and trip milestones.</p>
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
