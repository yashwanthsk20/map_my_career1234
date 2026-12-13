import React, { useEffect, useRef, useState, useCallback } from 'react';
import api from '../../api/api.js';
import '../AdminCommon.css';

const PAGE_SLUGS = ['home', 'about-us', 'services', 'contact-us'];

// Turns "/uploads/x.jpg" into a full URL that works whether the API is proxied or on another origin
const API_ORIGIN = String(api.defaults?.baseURL || '').replace(/\/api\/?$/, '');
const imgUrl = (p) => (!p ? '' : /^https?:\/\//i.test(p) ? p : API_ORIGIN + p);

const EMPTY_POST = {
  _id: '', title: '', slug: '', excerpt: '', content: '',
  category: '', author: 'MapMyCareer360 Team', isPublished: true, coverImage: '',
};

/* ============================ STATIC PAGES TAB ============================ */
function StaticPagesTab() {
  const [slug, setSlug] = useState('about-us');
  const [title, setTitle] = useState('');
  const [contentText, setContentText] = useState('');
  const [saving, setSaving] = useState(false);
  const [savedMsg, setSavedMsg] = useState('');

  useEffect(() => {
    setSavedMsg('');
    api.get(`/pages/${slug}`).then((res) => {
      const page = res.data.page;
      setTitle(page?.title || '');
      setContentText(page?.content?.body || '');
    });
  }, [slug]);

  const save = async (e) => {
    e.preventDefault();
    setSaving(true); setSavedMsg('');
    try {
      await api.put(`/admin/pages/${slug}`, { title, content: { body: contentText } });
      setSavedMsg('Saved successfully.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <>
      <div className="mmc-admin-toolbar">
        <select value={slug} onChange={(e) => setSlug(e.target.value)}>
          {PAGE_SLUGS.map((s) => <option key={s} value={s}>{s}</option>)}
        </select>
      </div>

      <form className="card mmc-admin-card" onSubmit={save} style={{ maxWidth: 700 }}>
        <div className="form-group"><label>Page Title</label><input value={title} onChange={(e) => setTitle(e.target.value)} /></div>
        <div className="form-group"><label>Content Body</label><textarea rows="8" value={contentText} onChange={(e) => setContentText(e.target.value)} /></div>
        {savedMsg && <p className="mmc-success-msg">{savedMsg}</p>}
        <button className="btn btn-primary" disabled={saving}>{saving ? 'Saving...' : 'Save Page'}</button>
      </form>
    </>
  );
}

/* ============================== BLOG TAB ============================== */
function BlogTab() {
  const [posts, setPosts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [form, setForm] = useState(null);          // null = list view, object = editor
  const [coverFile, setCoverFile] = useState(null);
  const [coverPreview, setCoverPreview] = useState('');
  const [removeCover, setRemoveCover] = useState(false);
  const [saving, setSaving] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [msg, setMsg] = useState({ type: '', text: '' });
  const contentRef = useRef(null);
  const inlineInputRef = useRef(null);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const res = await api.get('/admin/blogs', { params: { limit: 100 } });
      setPosts(res.data.posts || []);
    } catch (err) {
      setMsg({ type: 'error', text: err.response?.data?.message || 'Could not load posts' });
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { load(); }, [load]);

  const openEditor = (post) => {
    setMsg({ type: '', text: '' });
    setCoverFile(null);
    setRemoveCover(false);
    setCoverPreview(post?.coverImage ? imgUrl(post.coverImage) : '');
    setForm(post ? { ...EMPTY_POST, ...post } : { ...EMPTY_POST });
  };

  const closeEditor = () => { setForm(null); setCoverFile(null); setCoverPreview(''); };

  const setField = (k, v) => setForm((f) => ({ ...f, [k]: v }));

  const onCoverChange = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > 5 * 1024 * 1024) { setMsg({ type: 'error', text: 'Cover image must be 5 MB or smaller' }); return; }
    setCoverFile(file);
    setRemoveCover(false);
    setCoverPreview(URL.createObjectURL(file));
  };

  const clearCover = () => {
    setCoverFile(null);
    setCoverPreview('');
    setRemoveCover(true);
  };

  // Upload an image and drop its markdown line into the content at the cursor
  const onInlineImage = async (e) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    if (file.size > 5 * 1024 * 1024) { setMsg({ type: 'error', text: 'Image must be 5 MB or smaller' }); return; }
    setUploading(true);
    setMsg({ type: '', text: '' });
    try {
      const fd = new FormData();
      fd.append('image', file);
      const res = await api.post('/admin/blogs/upload-image', fd, { headers: { 'Content-Type': 'multipart/form-data' } });
      const snippet = `\n\n![${file.name.replace(/\.[^.]+$/, '')}](${res.data.url})\n\n`;
      const ta = contentRef.current;
      const start = ta ? ta.selectionStart : form.content.length;
      const end = ta ? ta.selectionEnd : form.content.length;
      const next = form.content.slice(0, start) + snippet + form.content.slice(end);
      setField('content', next);
      setMsg({ type: 'success', text: 'Image inserted into the content.' });
    } catch (err) {
      setMsg({ type: 'error', text: err.response?.data?.message || 'Image upload failed' });
    } finally {
      setUploading(false);
    }
  };

  const save = async (e) => {
    e.preventDefault();
    if (!form.title.trim()) { setMsg({ type: 'error', text: 'Title is required' }); return; }
    setSaving(true);
    setMsg({ type: '', text: '' });
    try {
      const fd = new FormData();
      ['title', 'slug', 'excerpt', 'content', 'category', 'author'].forEach((k) => fd.append(k, form[k] || ''));
      fd.append('isPublished', String(!!form.isPublished));
      if (coverFile) fd.append('coverImage', coverFile);
      if (removeCover && !coverFile) fd.append('removeCover', 'true');

      const cfg = { headers: { 'Content-Type': 'multipart/form-data' } };
      if (form._id) await api.put(`/admin/blogs/${form._id}`, fd, cfg);
      else await api.post('/admin/blogs', fd, cfg);

      await load();
      closeEditor();
      setMsg({ type: 'success', text: 'Blog post saved.' });
    } catch (err) {
      setMsg({ type: 'error', text: err.response?.data?.message || 'Could not save the post' });
    } finally {
      setSaving(false);
    }
  };

  const remove = async (post) => {
    if (!window.confirm(`Delete "${post.title}"? This cannot be undone.`)) return;
    try {
      await api.delete(`/admin/blogs/${post._id}`);
      setPosts((p) => p.filter((x) => x._id !== post._id));
    } catch (err) {
      setMsg({ type: 'error', text: err.response?.data?.message || 'Could not delete' });
    }
  };

  const togglePublish = async (post) => {
    try {
      const fd = new FormData();
      fd.append('isPublished', String(!post.isPublished));
      await api.put(`/admin/blogs/${post._id}`, fd, { headers: { 'Content-Type': 'multipart/form-data' } });
      setPosts((p) => p.map((x) => (x._id === post._id ? { ...x, isPublished: !post.isPublished } : x)));
    } catch (err) {
      setMsg({ type: 'error', text: err.response?.data?.message || 'Could not update' });
    }
  };

  const Message = () => (msg.text ? (
    <p className={msg.type === 'error' ? 'mmc-error-msg' : 'mmc-success-msg'} style={msg.type === 'error' ? { color: '#c0392b' } : undefined}>
      {msg.text}
    </p>
  ) : null);

  /* ---------- Editor view ---------- */
  if (form) {
    return (
      <form className="card mmc-admin-card" onSubmit={save} style={{ maxWidth: 820 }}>
        <h2 style={{ marginTop: 0 }}>{form._id ? 'Edit Blog Post' : 'New Blog Post'}</h2>

        <div className="form-group">
          <label>Title *</label>
          <input value={form.title} onChange={(e) => setField('title', e.target.value)} required />
        </div>

        <div className="form-group">
          <label>URL slug (optional - auto-created from the title)</label>
          <input value={form.slug} onChange={(e) => setField('slug', e.target.value)} placeholder="how-to-choose-a-career" />
        </div>

        <div style={{ display: 'flex', gap: 12, flexWrap: 'wrap' }}>
          <div className="form-group" style={{ flex: 1, minWidth: 200 }}>
            <label>Category</label>
            <input value={form.category} onChange={(e) => setField('category', e.target.value)} placeholder="Career Guidance" />
          </div>
          <div className="form-group" style={{ flex: 1, minWidth: 200 }}>
            <label>Author</label>
            <input value={form.author} onChange={(e) => setField('author', e.target.value)} />
          </div>
        </div>

        <div className="form-group">
          <label>Short summary (shown on the blog list)</label>
          <textarea rows="2" maxLength={400} value={form.excerpt} onChange={(e) => setField('excerpt', e.target.value)} />
        </div>

        <div className="form-group">
          <label>Cover image</label>
          {coverPreview && (
            <div style={{ marginBottom: 8 }}>
              <img src={coverPreview} alt="Cover preview" style={{ maxWidth: 260, maxHeight: 160, borderRadius: 8, display: 'block', objectFit: 'cover' }} />
              <button type="button" className="btn" style={{ marginTop: 6 }} onClick={clearCover}>Remove cover image</button>
            </div>
          )}
          <input type="file" accept="image/jpeg,image/png,image/webp,image/gif" onChange={onCoverChange} />
        </div>

        <div className="form-group">
          <label>Article content</label>
          <div style={{ marginBottom: 6 }}>
            <button type="button" className="btn" onClick={() => inlineInputRef.current?.click()} disabled={uploading}>
              {uploading ? 'Uploading...' : '+ Insert image into content'}
            </button>
            <input ref={inlineInputRef} type="file" accept="image/jpeg,image/png,image/webp,image/gif" onChange={onInlineImage} style={{ display: 'none' }} />
            <small style={{ marginLeft: 10, opacity: 0.7 }}>Click inside the text where you want the image first. Leave a blank line between paragraphs.</small>
          </div>
          <textarea ref={contentRef} rows="16" value={form.content} onChange={(e) => setField('content', e.target.value)} />
        </div>

        <div className="form-group">
          <label style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <input type="checkbox" checked={!!form.isPublished} onChange={(e) => setField('isPublished', e.target.checked)} style={{ width: 'auto' }} />
            Published (visible on the website)
          </label>
        </div>

        <Message />
        <div style={{ display: 'flex', gap: 10 }}>
          <button className="btn btn-primary" disabled={saving}>{saving ? 'Saving...' : form._id ? 'Update Post' : 'Publish Post'}</button>
          <button type="button" className="btn" onClick={closeEditor}>Cancel</button>
        </div>
      </form>
    );
  }

  /* ---------- List view ---------- */
  return (
    <div>
      <div className="mmc-admin-toolbar">
        <button className="btn btn-primary" onClick={() => openEditor(null)}>+ New Blog Post</button>
      </div>
      <Message />
      {loading ? <p>Loading...</p> : posts.length === 0 ? (
        <div className="card mmc-admin-card"><p>No blog posts yet. Click "New Blog Post" to add your first one.</p></div>
      ) : (
        <div style={{ display: 'grid', gap: 12 }}>
          {posts.map((p) => (
            <div key={p._id} className="card mmc-admin-card" style={{ display: 'flex', gap: 14, alignItems: 'center', flexWrap: 'wrap' }}>
              {p.coverImage ? (
                <img src={imgUrl(p.coverImage)} alt="" style={{ width: 96, height: 64, objectFit: 'cover', borderRadius: 6 }} />
              ) : (
                <div style={{ width: 96, height: 64, borderRadius: 6, background: '#e7ecf3' }} />
              )}
              <div style={{ flex: 1, minWidth: 200 }}>
                <strong>{p.title}</strong>
                <div style={{ fontSize: 13, opacity: 0.7 }}>
                  {p.category || 'Uncategorised'} · {new Date(p.publishedAt || p.createdAt).toLocaleDateString('en-IN')} · /blog/{p.slug}
                </div>
                <span style={{ fontSize: 12, color: p.isPublished ? '#1e8a4c' : '#b9770e' }}>
                  {p.isPublished ? 'Published' : 'Draft'}
                </span>
              </div>
              <div style={{ display: 'flex', gap: 8 }}>
                <button className="btn" onClick={() => togglePublish(p)}>{p.isPublished ? 'Unpublish' : 'Publish'}</button>
                <button className="btn" onClick={() => openEditor(p)}>Edit</button>
                <button className="btn" onClick={() => remove(p)} style={{ color: '#c0392b' }}>Delete</button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

/* ================================ PAGE ================================ */
export default function ManagePages() {
  const [tab, setTab] = useState('blog');

  return (
    <div>
      <div className="mmc-admin-page-header">
        <div>
          <h1>Website Pages & Content</h1>
          <p>Edit static page content and manage your blog posts (with images).</p>
        </div>
      </div>

      <div className="mmc-admin-toolbar" style={{ gap: 8 }}>
        <button className={`btn ${tab === 'blog' ? 'btn-primary' : ''}`} onClick={() => setTab('blog')}>Blog Posts</button>
        <button className={`btn ${tab === 'static' ? 'btn-primary' : ''}`} onClick={() => setTab('static')}>Static Pages</button>
      </div>

      {tab === 'blog' ? <BlogTab /> : <StaticPagesTab />}
    </div>
  );
}