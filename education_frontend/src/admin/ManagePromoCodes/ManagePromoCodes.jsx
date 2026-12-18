import React, { useEffect, useState } from 'react';
import api from '../../api/api.js';
import AdminPagination from '../AdminPagination.jsx';
import '../AdminCommon.css';

const emptyForm = {
  code: '',
  description: '',
  discountType: 'percent',
  discountValue: '',
  maxDiscount: '',
  applicablePlans: [],
  usageLimit: 0,
  perStudentLimit: 1,
  validFrom: '',
  validUntil: '',
  isActive: true,
};

const toDateInput = (d) => (d ? new Date(d).toISOString().slice(0, 10) : '');

// Random code like MMC-7K4QX2 (no look-alike characters)
function randomCode() {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  let out = '';
  for (let i = 0; i < 6; i += 1) out += chars[Math.floor(Math.random() * chars.length)];
  return `MMC${out}`;
}

// Same rule as the server: whole rupees, Rs 1 floor unless fully free
function discountedPrice(price, f) {
  const value = Number(f.discountValue) || 0;
  let discount = f.discountType === 'percent' ? (price * value) / 100 : value;
  const cap = Number(f.maxDiscount) || 0;
  if (cap > 0) discount = Math.min(discount, cap);
  const raw = Math.max(0, price - discount);
  return raw === 0 ? 0 : Math.max(1, Math.round(raw));
}

function discountLabel(c) {
  const base = c.discountType === 'percent' ? `${c.discountValue}% off` : `₹${c.discountValue} off`;
  return c.discountType === 'percent' && c.maxDiscount > 0 ? `${base} (max ₹${c.maxDiscount})` : base;
}

function statusOf(c) {
  const now = new Date();
  if (!c.isActive) return { text: 'Inactive', cls: 'badge-dream' };
  if (c.validUntil && now > new Date(c.validUntil)) return { text: 'Expired', cls: 'badge-dream' };
  if (c.validFrom && now < new Date(c.validFrom)) return { text: 'Scheduled', cls: 'badge-moderate' };
  if (c.usageLimit > 0 && c.usedCount >= c.usageLimit) return { text: 'Fully used', cls: 'badge-dream' };
  return { text: 'Active', cls: 'badge-safe' };
}

export default function ManagePromoCodes() {
  const [codes, setCodes] = useState([]);
  const [plans, setPlans] = useState([]);
  const [pagination, setPagination] = useState(null);
  const [page, setPage] = useState(1);
  const [showModal, setShowModal] = useState(false);
  const [form, setForm] = useState(emptyForm);
  const [editingId, setEditingId] = useState(null);
  const [msg, setMsg] = useState('');
  const [saving, setSaving] = useState(false);

  const load = (p = page) =>
    api.get('/admin/promo-codes', { params: { page: p, limit: 15 } }).then((res) => {
      setCodes(res.data.promoCodes);
      setPagination(res.data.pagination);
    });

  useEffect(() => { api.get('/admin/subscription-plans').then((res) => setPlans(res.data.plans)).catch(() => {}); }, []);
  useEffect(() => { load(page); }, [page]); // eslint-disable-line

  const openNew = () => { setForm({ ...emptyForm, code: randomCode() }); setEditingId(null); setMsg(''); setShowModal(true); };
  const openEdit = (c) => {
    setForm({
      ...emptyForm,
      ...c,
      maxDiscount: c.maxDiscount || '',
      applicablePlans: (c.applicablePlans || []).map((p) => (typeof p === 'object' ? p._id : p)),
      validFrom: toDateInput(c.validFrom),
      validUntil: toDateInput(c.validUntil),
    });
    setEditingId(c._id);
    setMsg('');
    setShowModal(true);
  };

  const togglePlan = (id) =>
    setForm((f) => ({
      ...f,
      applicablePlans: f.applicablePlans.includes(id) ? f.applicablePlans.filter((x) => x !== id) : [...f.applicablePlans, id],
    }));

  const save = async (e) => {
    e.preventDefault();
    setMsg('');
    const value = Number(form.discountValue);
    if (!(value > 0)) return setMsg('Enter a discount greater than 0.');
    if (form.discountType === 'percent' && value > 100) return setMsg('Percent discount cannot be more than 100.');
    if (form.validFrom && form.validUntil && form.validUntil < form.validFrom) return setMsg('"Valid until" must be after "Valid from".');

    const payload = {
      code: form.code.trim().toUpperCase(),
      description: form.description,
      discountType: form.discountType,
      discountValue: value,
      maxDiscount: form.discountType === 'percent' ? Number(form.maxDiscount) || 0 : 0,
      applicablePlans: form.applicablePlans,
      usageLimit: Number(form.usageLimit) || 0,
      perStudentLimit: Number(form.perStudentLimit) || 0,
      validFrom: form.validFrom || null,
      // end of the chosen day, so the code works the whole last day
      validUntil: form.validUntil ? new Date(`${form.validUntil}T23:59:59`).toISOString() : null,
      isActive: form.isActive,
    };
    setSaving(true);
    try {
      if (editingId) await api.put(`/admin/promo-codes/${editingId}`, payload);
      else await api.post('/admin/promo-codes', payload);
      setShowModal(false);
      load(page);
    } catch (err) {
      setMsg(err?.response?.data?.message || 'Could not save the promo code.');
    } finally {
      setSaving(false);
    }
  };

  const toggleActive = async (c) => {
    await api.put(`/admin/promo-codes/${c._id}`, { isActive: !c.isActive });
    load(page);
  };

  const remove = async (c) => {
    if (!window.confirm(`Delete promo code ${c.code}?`)) return;
    await api.delete(`/admin/promo-codes/${c._id}`);
    load(page);
  };

  const previewPlans = (form.applicablePlans.length ? plans.filter((p) => form.applicablePlans.includes(p._id)) : plans);

  return (
    <div>
      <div className="mmc-admin-page-header">
        <div>
          <h1>Promo Codes</h1>
          <p>Create discount codes students can apply on the Subscription page. Discount is applied on the plan's offer price.</p>
        </div>
        <button className="btn btn-primary" onClick={openNew}>+ New Promo Code</button>
      </div>

      <div className="card">
        <div className="table-wrap">
          <table>
            <thead>
              <tr><th>Code</th><th>Discount</th><th>Plans</th><th>Used</th><th>Valid</th><th>Status</th><th>Actions</th></tr>
            </thead>
            <tbody>
              {codes.map((c) => {
                const st = statusOf(c);
                return (
                  <tr key={c._id}>
                    <td><strong>{c.code}</strong>{c.description && <><br /><small>{c.description}</small></>}</td>
                    <td>{discountLabel(c)}</td>
                    <td>{c.applicablePlans?.length ? c.applicablePlans.map((p) => p.name).join(', ') : 'All plans'}</td>
                    <td>{c.usedCount}{c.usageLimit > 0 ? ` / ${c.usageLimit}` : ' / ∞'}</td>
                    <td>
                      {c.validFrom ? new Date(c.validFrom).toLocaleDateString() : 'Now'} →{' '}
                      {c.validUntil ? new Date(c.validUntil).toLocaleDateString() : 'No end'}
                    </td>
                    <td><span className={`badge ${st.cls}`}>{st.text}</span></td>
                    <td className="mmc-admin-actions">
                      <button className={c.isActive ? 'mmc-admin-btn-delete' : 'mmc-admin-btn-edit'} onClick={() => toggleActive(c)}>
                        {c.isActive ? 'Disable' : 'Enable'}
                      </button>
                      <button className="mmc-admin-btn-edit" onClick={() => openEdit(c)}>Edit</button>
                      <button className="mmc-admin-btn-delete" onClick={() => remove(c)}>Delete</button>
                    </td>
                  </tr>
                );
              })}
              {!codes.length && <tr><td colSpan="7" style={{ textAlign: 'center', color: '#6b7a90' }}>No promo codes yet. Click "+ New Promo Code".</td></tr>}
            </tbody>
          </table>
        </div>
        <AdminPagination pagination={pagination} onPageChange={setPage} />
      </div>

      {showModal && (
        <div className="mmc-admin-modal-backdrop" onClick={() => setShowModal(false)}>
          <div className="mmc-admin-modal" style={{ maxHeight: '90vh', overflowY: 'auto' }} onClick={(e) => e.stopPropagation()}>
            <h3>{editingId ? 'Edit Promo Code' : 'New Promo Code'}</h3>
            <form onSubmit={save}>
              <div className="form-group">
                <label>Code</label>
                <div style={{ display: 'flex', gap: 8 }}>
                  <input value={form.code} onChange={(e) => setForm({ ...form, code: e.target.value.toUpperCase().replace(/\s/g, '') })} required minLength={3} />
                  <button type="button" className="btn btn-outline" onClick={() => setForm({ ...form, code: randomCode() })}>Generate</button>
                </div>
              </div>

              <div className="form-group">
                <label>Description (only for you)</label>
                <input value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} placeholder="e.g. Diwali offer" />
              </div>

              <div className="form-group">
                <label>Discount type</label>
                <select value={form.discountType} onChange={(e) => setForm({ ...form, discountType: e.target.value })}>
                  <option value="percent">Percentage (%)</option>
                  <option value="flat">Flat amount (₹)</option>
                </select>
              </div>

              <div className="form-group">
                <label>{form.discountType === 'percent' ? 'Discount (%)' : 'Discount amount (₹)'}</label>
                <input type="number" min="1" max={form.discountType === 'percent' ? 100 : undefined} value={form.discountValue} onChange={(e) => setForm({ ...form, discountValue: e.target.value })} required />
              </div>

              {form.discountType === 'percent' && (
                <div className="form-group">
                  <label>Maximum discount (₹) - optional cap</label>
                  <input type="number" min="0" value={form.maxDiscount} onChange={(e) => setForm({ ...form, maxDiscount: e.target.value })} placeholder="Empty = no cap" />
                </div>
              )}

              <div className="form-group">
                <label>Applies to plans</label>
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: 12 }}>
                  {plans.map((p) => (
                    <label key={p._id} style={{ fontWeight: 500, display: 'flex', gap: 6, alignItems: 'center' }}>
                      <input type="checkbox" style={{ width: 'auto' }} checked={form.applicablePlans.includes(p._id)} onChange={() => togglePlan(p._id)} />
                      {p.name}
                    </label>
                  ))}
                </div>
                <small style={{ color: '#6b7a90' }}>Nothing ticked = valid for all plans.</small>
              </div>

              <div style={{ display: 'flex', gap: 12 }}>
                <div className="form-group" style={{ flex: 1 }}>
                  <label>Total uses allowed</label>
                  <input type="number" min="0" value={form.usageLimit} onChange={(e) => setForm({ ...form, usageLimit: e.target.value })} />
                  <small style={{ color: '#6b7a90' }}>0 = unlimited</small>
                </div>
                <div className="form-group" style={{ flex: 1 }}>
                  <label>Uses per student</label>
                  <input type="number" min="0" value={form.perStudentLimit} onChange={(e) => setForm({ ...form, perStudentLimit: e.target.value })} />
                  <small style={{ color: '#6b7a90' }}>0 = unlimited</small>
                </div>
              </div>

              <div style={{ display: 'flex', gap: 12 }}>
                <div className="form-group" style={{ flex: 1 }}>
                  <label>Valid from</label>
                  <input type="date" value={form.validFrom} onChange={(e) => setForm({ ...form, validFrom: e.target.value })} />
                </div>
                <div className="form-group" style={{ flex: 1 }}>
                  <label>Valid until</label>
                  <input type="date" value={form.validUntil} onChange={(e) => setForm({ ...form, validUntil: e.target.value })} />
                </div>
              </div>

              <div className="form-group">
                <label style={{ display: 'flex', gap: 8, alignItems: 'center', fontWeight: 600 }}>
                  <input type="checkbox" style={{ width: 'auto' }} checked={form.isActive} onChange={(e) => setForm({ ...form, isActive: e.target.checked })} />
                  Active
                </label>
              </div>

              {Number(form.discountValue) > 0 && previewPlans.length > 0 && (
                <div style={{ background: '#f0f7ff', borderRadius: 10, padding: '10px 14px', marginBottom: 14, fontSize: '0.85rem' }}>
                  <strong>Student will pay:</strong>
                  {previewPlans.map((p) => (
                    <div key={p._id}>
                      {p.name}: <s style={{ color: '#6b7a90' }}>₹{p.price}</s> → <strong>₹{discountedPrice(p.price, form)}</strong>
                    </div>
                  ))}
                </div>
              )}

              {msg && <p className="error-state">{msg}</p>}
              <div className="mmc-admin-modal-actions">
                <button type="button" className="btn btn-outline" onClick={() => setShowModal(false)}>Cancel</button>
                <button type="submit" className="btn btn-primary" disabled={saving}>{saving ? 'Saving...' : 'Save'}</button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}