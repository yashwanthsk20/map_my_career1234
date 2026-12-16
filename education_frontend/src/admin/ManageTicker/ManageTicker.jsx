import React, { useEffect, useState } from 'react';
import api from '../../api/api.js';
import '../AdminCommon.css';

const empty = { text: '', link: '', order: 0, isActive: true };

export default function ManageTicker() {
  const [items, setItems] = useState([]);
  const [form, setForm] = useState(empty);
  const [editingId, setEditingId] = useState(null);

  const load = () => api.get('/admin/ticker').then((res) => setItems(res.data.items || []));
  useEffect(() => { load(); }, []);

  const save = async (e) => {
    e.preventDefault();
    if (editingId) await api.put(`/admin/ticker/${editingId}`, form);
    else await api.post('/admin/ticker', form);
    setForm(empty); setEditingId(null); load();
  };
  const edit = (i) => { setForm({ text: i.text, link: i.link || '', order: i.order, isActive: i.isActive }); setEditingId(i._id); };
  const toggle = async (i) => { await api.put(`/admin/ticker/${i._id}`, { isActive: !i.isActive }); load(); };
  const remove = async (id) => {
    if (!window.confirm('Delete this item?')) return;
    await api.delete(`/admin/ticker/${id}`); load();
  };

  return (
    <div>
      <div className="mmc-admin-page-header">
        <div>
          <h1>Scrolling Banner / News</h1>
          <p>Items shown in the moving strip on the home page. Add exam names, announcements or news.</p>
        </div>
      </div>

      <div className="card" style={{ padding: 20, marginBottom: 20 }}>
        <form onSubmit={save}>
          <div className="form-group"><label>Text</label>
            <input required value={form.text} onChange={(e) => setForm({ ...form, text: e.target.value })} /></div>
          <div className="form-group"><label>Link (optional)</label>
            <input placeholder="/kcet-predictor or https://..." value={form.link}
              onChange={(e) => setForm({ ...form, link: e.target.value })} /></div>
          <div className="form-group"><label>Order</label>
            <input type="number" value={form.order} onChange={(e) => setForm({ ...form, order: e.target.value })} /></div>
          <button className="btn btn-primary" type="submit">{editingId ? 'Update' : '+ Add Item'}</button>
          {editingId && <button type="button" className="btn btn-outline" style={{ marginLeft: 8 }}
            onClick={() => { setForm(empty); setEditingId(null); }}>Cancel</button>}
        </form>
      </div>

      <div className="card">
        {items.length === 0 ? <div className="empty-state">No items yet. The site shows its default list.</div> : (
          <div className="table-wrap"><table>
            <thead><tr><th>Text</th><th>Link</th><th>Order</th><th>Visible</th><th>Actions</th></tr></thead>
            <tbody>{items.map((i) => (
              <tr key={i._id}>
                <td>{i.text}</td><td>{i.link || '—'}</td><td>{i.order}</td>
                <td><button className="mmc-admin-btn-edit" onClick={() => toggle(i)}>{i.isActive ? 'Hide' : 'Show'}</button></td>
                <td className="mmc-admin-actions">
                  <button className="mmc-admin-btn-edit" onClick={() => edit(i)}>Edit</button>
                  <button className="mmc-admin-btn-delete" onClick={() => remove(i._id)}>Delete</button>
                </td>
              </tr>
            ))}</tbody>
          </table></div>
        )}
      </div>
    </div>
  );
}