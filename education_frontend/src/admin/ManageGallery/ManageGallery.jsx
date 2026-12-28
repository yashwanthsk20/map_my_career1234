import React, { useEffect, useRef, useState } from 'react';
import api, { getImageUrl } from '../../api/api.js';
import '../AdminCommon.css';

const empty = { title: '', caption: '', order: 0 };
const W = 1000;
const H = 1250; // every photo is saved as 4:5
const START = { zoom: 1, x: 50, y: 50 };

export default function ManageGallery() {
  const [images, setImages] = useState([]);
  const [showModal, setShowModal] = useState(false);
  const [form, setForm] = useState(empty);
  const [editingId, setEditingId] = useState(null);
  const [error, setError] = useState('');
  const [source, setSource] = useState(null); // loaded image being cropped
  const [crop, setCrop] = useState(START);
  const [changed, setChanged] = useState(false);
  const canvasRef = useRef(null);

  const load = () => api.get('/admin/gallery').then((res) => setImages(res.data.images || []));
  useEffect(() => { load(); }, []);

  const loadImage = (url, isNew) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => { setSource(img); setCrop(START); setChanged(isNew); };
    img.onerror = () => setError('Could not open this image. Please choose the file again.');
    img.src = url;
  };

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas || !source) return;
    const unit = Math.min(source.width / 4, source.height / 5) / crop.zoom;
    const sw = unit * 4;
    const sh = unit * 5;
    const ctx = canvas.getContext('2d');
    ctx.fillStyle = '#fff';
    ctx.fillRect(0, 0, W, H);
    ctx.drawImage(source, ((source.width - sw) * crop.x) / 100, ((source.height - sh) * crop.y) / 100, sw, sh, 0, 0, W, H);
  }, [source, crop, showModal]);

  const open = (g) => {
    setForm(g ? { title: g.title || '', caption: g.caption || '', order: g.order } : empty);
    setEditingId(g ? g._id : null);
    setSource(null);
    setError('');
    setShowModal(true);
    if (g) loadImage(getImageUrl(g.image), false);
  };

  const move = (key, value) => { setCrop((c) => ({ ...c, [key]: Number(value) })); setChanged(true); };

  const save = async (e) => {
    e.preventDefault();
    try {
      const fd = new FormData();
      Object.entries(form).forEach(([k, v]) => fd.append(k, v));
      if (source && changed) {
        const blob = await new Promise((done) => canvasRef.current.toBlob(done, 'image/jpeg', 0.9));
        fd.append('image', blob, 'photo.jpg');
      }
      const cfg = { headers: { 'Content-Type': 'multipart/form-data' } };
      if (editingId) await api.put(`/admin/gallery/${editingId}`, fd, cfg);
      else await api.post('/admin/gallery', fd, cfg);
      setShowModal(false);
      load();
    } catch (err) { setError(err?.response?.data?.message || 'Could not save.'); }
  };

  const toggle = async (g) => {
    const fd = new FormData();
    fd.append('isActive', String(!g.isActive));
    await api.put(`/admin/gallery/${g._id}`, fd, { headers: { 'Content-Type': 'multipart/form-data' } });
    load();
  };
  const remove = async (id) => {
    if (!window.confirm('Delete this photo?')) return;
    await api.delete(`/admin/gallery/${id}`);
    load();
  };

  return (
    <div>
      <div className="mmc-admin-page-header">
        <div><h1>Gallery</h1><p>Photos shown on the About page and the scholarship gallery.</p></div>
        <button className="btn btn-primary" onClick={() => open(null)}>+ Add Photo</button>
      </div>
      <div className="card">
        {images.length === 0 ? <div className="empty-state">No photos yet.</div> : (
          <div className="table-wrap"><table>
            <thead><tr><th>Photo</th><th>Title</th><th>Order</th><th>Visible</th><th>Actions</th></tr></thead>
            <tbody>{images.map((g) => (
              <tr key={g._id}>
                <td><img src={getImageUrl(g.image)} alt={g.title || 'photo'} style={{ width: 56, height: 70, objectFit: 'cover', borderRadius: 6 }} /></td>
                <td>{g.title || '—'}</td><td>{g.order}</td>
                <td><button className="mmc-admin-btn-edit" onClick={() => toggle(g)}>{g.isActive ? 'Hide' : 'Show'}</button></td>
                <td className="mmc-admin-actions">
                  <button className="mmc-admin-btn-edit" onClick={() => open(g)}>Edit / Crop</button>
                  <button className="mmc-admin-btn-delete" onClick={() => remove(g._id)}>Delete</button>
                </td>
              </tr>
            ))}</tbody>
          </table></div>
        )}
      </div>

      {showModal && (
        <div className="mmc-admin-modal-backdrop" onClick={() => setShowModal(false)}>
          <div className="mmc-admin-modal" style={{ maxHeight: '90vh', overflowY: 'auto' }} onClick={(e) => e.stopPropagation()}>
            <h3>{editingId ? 'Edit Photo' : 'Add Photo'}</h3>
            <form onSubmit={save}>
              <div className="form-group"><label>Title</label>
                <input value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} /></div>
              <div className="form-group"><label>Caption</label>
                <textarea rows="2" value={form.caption} onChange={(e) => setForm({ ...form, caption: e.target.value })} /></div>
              <div className="form-group"><label>Order</label>
                <input type="number" value={form.order} onChange={(e) => setForm({ ...form, order: e.target.value })} /></div>
              <div className="form-group"><label>Image</label>
                <input type="file" accept="image/*" required={!editingId}
                  onChange={(e) => e.target.files[0] && loadImage(URL.createObjectURL(e.target.files[0]), true)} /></div>
              {source && (
                <div className="form-group">
                  <canvas ref={canvasRef} width={W} height={H} style={{ width: 240, height: 300, display: 'block', margin: '0 auto' }} />
                  {[['zoom', 'Zoom', 1, 3], ['x', 'Left / right', 0, 100], ['y', 'Up / down', 0, 100]].map(([key, label, min, max]) => (
                    <label key={key}>{label}
                      <input type="range" min={min} max={max} step="0.01" value={crop[key]} onChange={(e) => move(key, e.target.value)} />
                    </label>
                  ))}
                </div>
              )}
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