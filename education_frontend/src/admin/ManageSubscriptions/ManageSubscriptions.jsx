import React, { useEffect, useState } from 'react';
import api from '../../api/api.js';
import AdminPagination from '../AdminPagination.jsx';
import '../AdminCommon.css';

const emptyPlan = { name: '', durationInDays: 30, mrp: '', price: '', features: '' };
const offPercent = (mrp, price) => {
  const m = Number(mrp), p = Number(price);
  return m > 0 && p > 0 && m > p ? Math.round(((m - p) / m) * 100) : 0;
};

// Prices entered here EXCLUDE GST. 18% is added when the student pays.
const GST_RATE = 0.18;
function addGst(base) {
  const basePaise = Math.round(Number(base) * 100);
  const gstPaise = Math.round(basePaise * GST_RATE);
  return { gst: (gstPaise / 100).toFixed(2), total: ((basePaise + gstPaise) / 100).toFixed(2) };
}

const TOOL_PRICE_FIELDS = [
  { key: 'assessment', label: 'Career Assessment', hint: 'One-time fee for a single Career Assessment attempt' },
  { key: 'kcet', label: 'KCET Predictor', hint: 'One-time fee to unlock one KCET prediction' },
  { key: 'pgcet', label: 'PGCET Predictor', hint: 'One-time fee to unlock one PGCET prediction' },
];

const STATUS_LABEL = { active: 'Active', cancelled: 'Inactive', expired: 'Expired' };
const toDateInput = (d) => (d ? new Date(d).toISOString().slice(0, 10) : '');

export default function ManageSubscriptions() {
  const [tab, setTab] = useState('subscriptions');
  const [plans, setPlans] = useState([]);
  const [subs, setSubs] = useState([]);
  const [pagination, setPagination] = useState(null);
  const [page, setPage] = useState(1);
  const [showModal, setShowModal] = useState(false);
  const [form, setForm] = useState(emptyPlan);
  const [editingId, setEditingId] = useState(null);
  const [planMsg, setPlanMsg] = useState('');

  // subscription edit
  const [subEdit, setSubEdit] = useState(null);
  const [subMsg, setSubMsg] = useState('');

  const [toolPrices, setToolPrices] = useState({ assessment: '', kcet: '', pgcet: '' });
  const [toolMsg, setToolMsg] = useState({ type: '', text: '' });
  const [toolSaving, setToolSaving] = useState(false);

  const loadPlans = () => api.get('/admin/subscription-plans').then((res) => setPlans(res.data.plans));
  const loadSubs = (p = page) => api.get('/admin/subscriptions', { params: { page: p, limit: 15 } })
    .then((res) => { setSubs(res.data.subscriptions); setPagination(res.data.pagination); });
  const loadToolPrices = () => api.get('/admin/tool-prices')
    .then((res) => setToolPrices({
      assessment: res.data.prices.assessment, kcet: res.data.prices.kcet, pgcet: res.data.prices.pgcet,
    }))
    .catch(() => setToolMsg({ type: 'error', text: 'Could not load tool prices.' }));

  useEffect(() => { loadPlans(); loadToolPrices(); }, []);
  useEffect(() => { if (tab === 'subscriptions') loadSubs(page); }, [tab, page]); // eslint-disable-line

  const openNew = () => { setPlanMsg(''); setForm(emptyPlan); setEditingId(null); setShowModal(true); };
  const openEdit = (plan) => { setPlanMsg(''); setForm({ ...plan, mrp: plan.mrp || '', features: (plan.features || []).join(', ') }); setEditingId(plan._id); setShowModal(true); };

  const savePlan = async (e) => {
    e.preventDefault();
    setPlanMsg('');
    const price = Number(form.price);
    const mrp = form.mrp === '' ? 0 : Number(form.mrp);
    if (!(price >= 1)) { setPlanMsg('Offer price must be at least ₹1.'); return; }
    if (mrp > 0 && mrp < price) { setPlanMsg('MRP must be higher than the offer price (or leave it empty).'); return; }
    const payload = { ...form, price, mrp, features: form.features.split(',').map((f) => f.trim()).filter(Boolean) };
    try {
      if (editingId) await api.put(`/admin/subscription-plans/${editingId}`, payload);
      else await api.post('/admin/subscription-plans', payload);
      setShowModal(false);
      loadPlans();
    } catch (err) {
      setPlanMsg(err?.response?.data?.message || 'Could not save the plan.');
    }
  };

  const deletePlan = async (id) => {
    if (!window.confirm('Delete this plan?')) return;
    await api.delete(`/admin/subscription-plans/${id}`);
    loadPlans();
  };

  const toggleSub = async (s) => {
    const next = s.status === 'active' ? 'cancelled' : 'active';
    if (!window.confirm(next === 'active' ? 'Activate this subscription?' : 'Deactivate this subscription? The student will lose paid access.')) return;
    try {
      await api.put(`/admin/subscriptions/${s._id}`, { status: next });
      loadSubs(page);
    } catch (err) {
      window.alert(err?.response?.data?.message || 'Could not update the subscription.');
    }
  };

  const openSubEdit = (s) => {
    setSubMsg('');
    setSubEdit({ id: s._id, name: s.student?.fullName || 'Student', status: s.status, endDate: toDateInput(s.endDate) });
  };

  const saveSub = async (e) => {
    e.preventDefault();
    setSubMsg('');
    try {
      await api.put(`/admin/subscriptions/${subEdit.id}`, { status: subEdit.status, endDate: subEdit.endDate });
      setSubEdit(null);
      loadSubs(page);
    } catch (err) {
      setSubMsg(err?.response?.data?.message || 'Could not save.');
    }
  };

  const saveToolPrices = async (e) => {
    e.preventDefault();
    setToolMsg({ type: '', text: '' });
    for (const f of TOOL_PRICE_FIELDS) {
      const v = Number(toolPrices[f.key]);
      if (!Number.isFinite(v) || v < 1) {
        setToolMsg({ type: 'error', text: `${f.label} price must be at least ₹1.` });
        return;
      }
    }
    setToolSaving(true);
    try {
      const res = await api.put('/admin/tool-prices', {
        assessment: Number(toolPrices.assessment), kcet: Number(toolPrices.kcet), pgcet: Number(toolPrices.pgcet),
      });
      setToolPrices({ assessment: res.data.prices.assessment, kcet: res.data.prices.kcet, pgcet: res.data.prices.pgcet });
      setToolMsg({ type: 'success', text: 'Prices saved. Students will see the new prices right away.' });
    } catch (err) {
      setToolMsg({ type: 'error', text: err.response?.data?.message || 'Could not save prices.' });
    } finally {
      setToolSaving(false);
    }
  };

  return (
    <div>
      <div className="mmc-admin-page-header">
        <div>
          <h1>Subscriptions</h1>
          <p>Manage subscription plans, individual tool prices and control purchased subscriptions.</p>
        </div>
        {tab === 'plans' && <button className="btn btn-primary" onClick={openNew}>+ New Plan</button>}
      </div>

      <div className="mmc-dash-tabs" style={{ marginBottom: 20 }}>
        <button className={tab === 'subscriptions' ? 'active' : ''} onClick={() => setTab('subscriptions')}>Purchased Subscriptions</button>
        <button className={tab === 'plans' ? 'active' : ''} onClick={() => setTab('plans')}>Plans</button>
        <button className={tab === 'toolPrices' ? 'active' : ''} onClick={() => setTab('toolPrices')}>Career Tool Pricing</button>
      </div>

      {tab === 'plans' && (
        <div className="card">
          <div className="table-wrap">
            <table>
              <thead><tr><th>Plan</th><th>MRP</th><th>Offer Price (excl. GST)</th><th>Student Pays (+18% GST)</th><th>Discount</th><th>Duration</th><th>Features</th><th>Actions</th></tr></thead>
              <tbody>
                {plans.map((p) => (
                  <tr key={p._id}>
                    <td>{p.name}</td>
                    <td>{Number(p.mrp) > Number(p.price) ? <s style={{ color: '#6b7a90' }}>₹{p.mrp}</s> : '—'}</td>
                    <td><strong>₹{p.price}</strong></td>
                    <td><strong>₹{addGst(p.price).total}</strong><br /><small>GST ₹{addGst(p.price).gst}</small></td>
                    <td>{offPercent(p.mrp, p.price) ? <span className="badge badge-safe">{offPercent(p.mrp, p.price)}% OFF</span> : '—'}</td>
                    <td>{p.durationInDays} days</td>
                    <td>{(p.features || []).join(', ')}</td>
                    <td className="mmc-admin-actions">
                      <button className="mmc-admin-btn-edit" onClick={() => openEdit(p)}>Edit</button>
                      <button className="mmc-admin-btn-delete" onClick={() => deletePlan(p._id)}>Delete</button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {tab === 'toolPrices' && (
        <form className="card" style={{ padding: 24, maxWidth: 560 }} onSubmit={saveToolPrices}>
          <h3 style={{ marginTop: 0 }}>Individual Career Tool Prices</h3>
          <p style={{ color: '#6b7a90', marginTop: 0 }}>
            What a student pays to use a single tool without a subscription. Enter prices without GST - 18% is added at checkout.
          </p>
          {TOOL_PRICE_FIELDS.map((f) => (
            <div className="form-group" key={f.key}>
              <label>{f.label} (₹, excl. GST)</label>
              <input
                type="number" min="1" step="1" required
                value={toolPrices[f.key]}
                onChange={(e) => setToolPrices({ ...toolPrices, [f.key]: e.target.value })}
              />
              <small style={{ color: '#6b7a90' }}>{f.hint}</small>
              {Number(toolPrices[f.key]) > 0 && (
                <small style={{ display: 'block', color: '#15803d', fontWeight: 600 }}>
                  Student pays ₹{addGst(toolPrices[f.key]).total} (includes GST ₹{addGst(toolPrices[f.key]).gst})
                </small>
              )}
            </div>
          ))}
          {toolMsg.text && (
            <p className={toolMsg.type === 'success' ? 'mmc-success-msg' : 'mmc-error-msg'} style={toolMsg.type === 'error' ? { color: '#c0392b' } : undefined}>
              {toolMsg.text}
            </p>
          )}
          <button className="btn btn-primary" disabled={toolSaving}>{toolSaving ? 'Saving...' : 'Save Prices'}</button>
        </form>
      )}

      {tab === 'subscriptions' && (
        <div className="card">
          <div className="table-wrap">
            <table>
              <thead><tr><th>Student</th><th>Plan</th><th>Amount Paid</th><th>Start</th><th>End</th><th>Status</th><th>Actions</th></tr></thead>
              <tbody>
                {subs.map((s) => (
                  <tr key={s._id}>
                    <td>{s.student ? <>{s.student.fullName} <br /><small>{s.student.email}</small></> : '—'}</td>
                    <td>{s.plan?.name || '—'}</td>
                    <td>₹{s.amountPaid}</td>
                    <td>{new Date(s.startDate).toLocaleDateString()}</td>
                    <td>{new Date(s.endDate).toLocaleDateString()}</td>
                    <td><span className={`badge ${s.status === 'active' ? 'badge-safe' : 'badge-dream'}`}>{STATUS_LABEL[s.status] || s.status}</span></td>
                    <td className="mmc-admin-actions">
                      <button className={s.status === 'active' ? 'mmc-admin-btn-delete' : 'mmc-admin-btn-edit'} onClick={() => toggleSub(s)}>
                        {s.status === 'active' ? 'Deactivate' : 'Activate'}
                      </button>
                      <button className="mmc-admin-btn-edit" onClick={() => openSubEdit(s)}>Edit</button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <AdminPagination pagination={pagination} onPageChange={setPage} />
        </div>
      )}

      {subEdit && (
        <div className="mmc-admin-modal-backdrop" onClick={() => setSubEdit(null)}>
          <div className="mmc-admin-modal" onClick={(e) => e.stopPropagation()}>
            <h3>Edit subscription - {subEdit.name}</h3>
            <form onSubmit={saveSub}>
              <div className="form-group">
                <label>Status</label>
                <select value={subEdit.status} onChange={(e) => setSubEdit({ ...subEdit, status: e.target.value })}>
                  <option value="active">Active</option>
                  <option value="cancelled">Inactive</option>
                  <option value="expired">Expired</option>
                </select>
              </div>
              <div className="form-group">
                <label>End date</label>
                <input type="date" value={subEdit.endDate} onChange={(e) => setSubEdit({ ...subEdit, endDate: e.target.value })} required />
              </div>
              {subMsg && <p className="error-state">{subMsg}</p>}
              <div className="mmc-admin-modal-actions">
                <button type="button" className="btn btn-outline" onClick={() => setSubEdit(null)}>Cancel</button>
                <button type="submit" className="btn btn-primary">Save</button>
              </div>
            </form>
          </div>
        </div>
      )}

      {showModal && (
        <div className="mmc-admin-modal-backdrop" onClick={() => setShowModal(false)}>
          <div className="mmc-admin-modal" onClick={(e) => e.stopPropagation()}>
            <h3>{editingId ? 'Edit Plan' : 'New Plan'}</h3>
            <form onSubmit={savePlan}>
              <div className="form-group"><label>Name</label><input value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} required /></div>
              <div className="form-group">
                <label>MRP / Original price (₹) - shown struck-out</label>
                <input type="number" min="0" placeholder="e.g. 2499 (leave empty for no strike-out)" value={form.mrp} onChange={(e) => setForm({ ...form, mrp: e.target.value })} />
              </div>
              <div className="form-group">
                <label>Offer price (₹, excl. GST)</label>
                <input type="number" min="1" placeholder="e.g. 999" value={form.price} onChange={(e) => setForm({ ...form, price: e.target.value })} required />
                {offPercent(form.mrp, form.price) > 0 && (
                  <small style={{ color: '#15803d', fontWeight: 600 }}>
                    Students will see: <s>₹{form.mrp}</s> ₹{form.price} ({offPercent(form.mrp, form.price)}% OFF)
                  </small>
                )}
                {Number(form.price) > 0 && (
                  <small style={{ display: 'block', color: '#15803d', fontWeight: 600 }}>
                    ₹{form.price} + 18% GST (₹{addGst(form.price).gst}) = ₹{addGst(form.price).total} to pay
                  </small>
                )}
              </div>
              <div className="form-group"><label>Duration (days)</label><input type="number" value={form.durationInDays} onChange={(e) => setForm({ ...form, durationInDays: e.target.value })} required /></div>
              <div className="form-group"><label>Features (comma separated)</label><textarea rows="3" value={form.features} onChange={(e) => setForm({ ...form, features: e.target.value })} /></div>
              {planMsg && <p className="error-state">{planMsg}</p>}
              <div className="mmc-admin-modal-actions">
                <button type="button" className="btn btn-outline" onClick={() => setShowModal(false)}>Cancel</button>
                <button type="submit" className="btn btn-primary">Save</button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}