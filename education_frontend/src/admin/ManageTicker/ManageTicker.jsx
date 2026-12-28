import React, { useEffect, useState } from 'react';
import api from '../../api/api.js';
import '../AdminCommon.css';

const empty = { text: '', link: '', order: 0, isActive: true };
const box = { padding: 20, marginBottom: 20 };

export default function ManageTicker() {
  const [items, setItems] = useState([]);
  const [form, setForm] = useState(empty);
  const [editingId, setEditingId] = useState(null);
  const [seconds, setSeconds] = useState(6);

  const load = () => api.get('/admin/ticker').then((res) => setItems(res.data.items || []));
  useEffect(() => {
    load();
    api.get('/ticker-speed').then((res) => setSeconds(res.data.seconds)).catch(() => {});
  }, []);

  const saveSpeed = async (e) => {
    e.preventDefault();
    try {
      await api.put('/admin/ticker-speed', { seconds });
      window.alert('Speed saved');
    } catch {
      window.alert('Could not save the speed');
    }
  };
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
  const field = (key, label, props) => (
    <div className="form-group"><label>{label}</label>
      <input {...props} value={form[key]} onChange={(e) => setForm({ ...form, [key]: e.target.value })} /></div>
  );

  return (
    <div>
      <div className="mmc-admin-page-header">
        <div><h1>Scrolling Banner / News</h1><p>Items shown in the moving strip on the home page.</p></div>
      </div>
      <form className="card" style={box} onSubmit={saveSpeed}>
        <div className="form-group"><label>Seconds per item (2 to 30, higher is slower)</label>
          <input type="number" min="2" max="30" required value={seconds} onChange={(e) => setSeconds(e.target.value)} /></div>
        <button className="btn btn-primary" type="submit">Save speed</button>
      </form>
      <form className="card" style={box} onSubmit={save}>
        {field('text', 'Text', { required: true })}
        {field('link', 'Link (optional)', { placeholder: '/kcet-predictor or https://...' })}
        {field('order', 'Order', { type: 'number' })}
        <button className="btn btn-primary" type="submit">{editingId ? 'Update' : '+ Add Item'}</button>
        {editingId && <button type="button" className="btn btn-outline" style={{ marginLeft: 8 }} onClick={() => { setForm(empty); setEditingId(null); }}>Cancel</button>}
      </form>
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