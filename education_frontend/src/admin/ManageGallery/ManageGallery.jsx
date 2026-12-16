import React, { useEffect, useState } from 'react';
import api, { getImageUrl } from '../../api/api.js';
import '../AdminCommon.css';

const empty = { title: '', caption: '', order: 0 };

export default function ManageGallery() {
  const [images, setImages] = useState([]);
  const [showModal, setShowModal] = useState(false);
  const [form, setForm] = useState(empty);
  const [file, setFile] = useState(null);
  const [editingId, setEditingId] = useState(null);
  const [error, setError] = useState('');

  const load = () => api.get('/admin/gallery').then((res) => setImages(res.data.images || []));
  useEffect(() => { load(); }, []);

  const openNew = () => { setForm(empty); setFile(null); setEditingId(null); setError(''); setShowModal(true); };
  const openEdit = (g) => {
    setForm({ title: g.title || '', caption: g.caption || '', order: g.order });
    setFile(null); setEditingId(g._id); setError(''); setShowModal(true);
  };

  const save = async (e) => {
    e.preventDefault();
    const fd = new FormData();
    Object.entries(form).forEach(([k, v]) => fd.append(k, v));
    if (file) fd.append('image', file);
    const cfg = { headers: { 'Content-Type': 'multipart/form-data' } };
    try {
      if (editingId) await api.put(`/admin/gallery/${editingId}`, fd, cfg);
      else await api.post('/admin/gallery', fd, cfg);
      setShowModal(false); load();
    } catch (err) { setError(err?.response?.data?.message || 'Could not save.'); }
  };
  const toggle = async (g) => {
    const fd = new FormData(); fd.append('isActive', String(!g.isActive));
    await api.put(`/admin/gallery/${g._id}`, fd, { headers: { 'Content-Type': 'multipart/form-data' } }); load();
  };
  const remove = async (id) => {
    if (!window.confirm('Delete this photo?')) return;
    await api.delete(`/admin/gallery/${id}`); load();
  };

  return (
    <div>
      <div className="mmc-admin-page-header">
        <div><h1>Gallery</h1><p>Photos shown in the gallery section of the About page.</p></div>
        <button className="btn btn-primary" onClick={openNew}>+ Add Photo</button>
      </div>
      <div className="card">
        {images.length === 0 ? <div className="empty-state">No photos yet.</div> : (
          <div className="table-wrap"><table>
            <thead><tr><th>Photo</th><th>Title</th><th>Order</th><th>Visible</th><th>Actions</th></tr></thead>
            <tbody>{images.map((g) => (
              <tr key={g._id}>
                <td><img src={getImageUrl(g.image)} alt={g.title || 'photo'} style={{ width: 72, height: 48, objectFit: 'cover', borderRadius: 6 }} /></td>
                <td>{g.title || '—'}</td><td>{g.order}</td>
                <td><button className="mmc-admin-btn-edit" onClick={() => toggle(g)}>{g.isActive ? 'Hide' : 'Show'}</button></td>
                <td className="mmc-admin-actions">
                  <button className="mmc-admin-btn-edit" onClick={() => openEdit(g)}>Edit</button>
                  <button className="mmc-admin-btn-delete" onClick={() => remove(g._id)}>Delete</button>
                </td>
              </tr>
            ))}</tbody>
          </table></div>
        )}
      </div>

      {showModal && (
        <div className="mmc-admin-modal-backdrop" onClick={() => setShowModal(false)}>
          <div className="mmc-admin-modal" onClick={(e) => e.stopPropagation()}>
            <h3>{editingId ? 'Edit Photo' : 'Add Photo'}</h3>
            <form onSubmit={save}>
              <div className="form-group"><label>Title</label>
                <input value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} /></div>
              <div className="form-group"><label>Caption</label>
                <textarea rows="2" value={form.caption} onChange={(e) => setForm({ ...form, caption: e.target.value })} /></div>
              <div className="form-group"><label>Order</label>
                <input type="number" value={form.order} onChange={(e) => setForm({ ...form, order: e.target.value })} /></div>
              <div className="form-group"><label>Image (JPG/PNG/WEBP, max 5 MB)</label>
                <input type="file" accept="image/*" required={!editingId} onChange={(e) => setFile(e.target.files[0])} /></div>
              {error && <p className="error-state">{error}</p>}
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