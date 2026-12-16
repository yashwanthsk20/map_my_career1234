import React, { useEffect, useRef, useState } from 'react';
import api, { getImageUrl } from '../../api/api.js';
import AdminPagination from '../AdminPagination.jsx';
import { COURSE_CATEGORIES } from '../../data/courseCategories.js';
import '../AdminCommon.css';
import './ManageColleges.css';

// options for the College page "Area" and "Course Type" filters
const AREA_OPTIONS = ['North', 'South', 'East', 'West', 'Central'];
const COURSE_TYPE_OPTIONS = ['Full Time', 'Part Time', 'Online'];
const CATEGORY_OPTIONS = [1, 2, 3, 4];

const emptyForm = {
  name: '', code: '', location: '', state: '', type: 'Private',
  area: '',
  category: '', // college category 1-4 (drives admission commission)
  courseTypes: ['Full Time'],
  establishedYear: '', affiliatedUniversity: '',
  about: '', description: '', rating: '', ranking: '',
  accreditations: '', specializations: '', facilities: '',
  programs: [], // ticked programs, e.g. ['B.E.', 'MBA', 'PGDM']
  tuitionAnnual: '', totalCourse: '', applicationFee: '',
  highestPackage: '', averagePackage: '', placementPercentage: '', topRecruiters: '',
  hostelAvailable: false,
  twoShareAvailable: false, twoShareFees: '',
  threeShareAvailable: false, threeShareFees: '',
  fourShareAvailable: false, fourShareFees: '',
  phone: '', email: '', website: '', brochureUrl: '', featured: false,
};

function toCommaList(arr) { return (arr || []).join(', '); }

export default function ManageColleges() {
  const [colleges, setColleges] = useState([]);
  const [pagination, setPagination] = useState(null);
  const [page, setPage] = useState(1);
  const [search, setSearch] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('');
  const [showModal, setShowModal] = useState(false);
  const [form, setForm] = useState(emptyForm);
  const [editingId, setEditingId] = useState(null);
  const [imageFile, setImageFile] = useState(null);
  const [logoFile, setLogoFile] = useState(null);
  const [galleryFiles, setGalleryFiles] = useState([]);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  // ---- category commission prices ----
  const [catPrices, setCatPrices] = useState({ 1: '', 2: '', 3: '', 4: '' });
  const [catMsg, setCatMsg] = useState({ type: '', text: '' });
  const [catSaving, setCatSaving] = useState(false);
  const [catOpen, setCatOpen] = useState(true);

  // ---- bulk upload state ----
  const [showBulk, setShowBulk] = useState(false);
  const [bulkFile, setBulkFile] = useState(null);
  const [bulkDuplicates, setBulkDuplicates] = useState('update'); // 'update' | 'skip'
  const [bulkUploading, setBulkUploading] = useState(false);
  const [bulkDownloading, setBulkDownloading] = useState(false);
  const [bulkError, setBulkError] = useState('');
  const [bulkResult, setBulkResult] = useState(null);
  const bulkInputRef = useRef(null);
  const [bulkImages, setBulkImages] = useState([]);
  const bulkImagesRef = useRef(null);

  const load = (p = page, s = search, c = categoryFilter) =>
    api.get('/colleges', { params: { page: p, limit: 12, search: s, category: c || undefined } })
      .then((res) => { setColleges(res.data.colleges); setPagination(res.data.pagination); });

  useEffect(() => { load(page, search, categoryFilter); }, [page]); // eslint-disable-line
  useEffect(() => { setPage(1); load(1, search, categoryFilter); }, [search, categoryFilter]); // eslint-disable-line

  // load the four category prices once
  useEffect(() => {
    api.get('/admin/referral-network/settings')
      .then((res) => {
        const s = res.data.settings || {};
        setCatPrices({
          1: s.categoryCommission1 ?? 0, 2: s.categoryCommission2 ?? 0,
          3: s.categoryCommission3 ?? 0, 4: s.categoryCommission4 ?? 0,
        });
      })
      .catch(() => setCatMsg({ type: 'error', text: 'Could not load category prices.' }));
  }, []);

  const saveCatPrices = async (e) => {
    e.preventDefault();
    setCatMsg({ type: '', text: '' });
    for (const n of CATEGORY_OPTIONS) {
      const v = Number(catPrices[n]);
      if (!Number.isFinite(v) || v < 0) {
        setCatMsg({ type: 'error', text: `Category ${n} amount must be 0 or more.` });
        return;
      }
    }
    setCatSaving(true);
    try {
      const res = await api.put('/admin/referral-network/settings', {
        categoryCommission1: Number(catPrices[1]),
        categoryCommission2: Number(catPrices[2]),
        categoryCommission3: Number(catPrices[3]),
        categoryCommission4: Number(catPrices[4]),
      });
      const s = res.data.settings || {};
      setCatPrices({
        1: s.categoryCommission1 ?? 0, 2: s.categoryCommission2 ?? 0,
        3: s.categoryCommission3 ?? 0, 4: s.categoryCommission4 ?? 0,
      });
      setCatMsg({ type: 'success', text: 'Category prices saved. They apply to admissions completed from now on.' });
    } catch (err) {
      setCatMsg({ type: 'error', text: err?.response?.data?.message || 'Could not save category prices.' });
    } finally {
      setCatSaving(false);
    }
  };

  const openNew = () => {
    setForm(emptyForm); setEditingId(null); setImageFile(null); setLogoFile(null); setGalleryFiles([]); setError('');
    setShowModal(true);
  };

  const openEdit = (c) => {
    setForm({
      name: c.name || '', code: c.code || '', location: c.location || '', state: c.state || '', type: c.type || 'Private',
      area: c.area || '',
      category: c.category ? String(c.category) : '',
      courseTypes: Array.isArray(c.courseTypes) && c.courseTypes.length ? c.courseTypes : ['Full Time'],
      establishedYear: c.establishedYear || '', affiliatedUniversity: c.affiliatedUniversity || '',
      about: c.about || '', description: c.description || '', rating: c.rating || '', ranking: c.ranking || '',
      accreditations: toCommaList(c.accreditations), specializations: toCommaList(c.specializations), facilities: toCommaList(c.facilities),
      programs: Array.isArray(c.programs) ? c.programs : [],
      tuitionAnnual: c.fees?.tuitionAnnual || c.fees?.annual || '', totalCourse: c.fees?.totalCourse || '', applicationFee: c.fees?.applicationFee || '',
      highestPackage: c.placements?.highestPackage || '', averagePackage: c.placements?.averagePackage || '',
      placementPercentage: c.placements?.placementPercentage || '', topRecruiters: toCommaList(c.placements?.topRecruiters),
      hostelAvailable: !!c.hostel?.available,
      twoShareAvailable: !!c.hostel?.twoShare?.available, twoShareFees: c.hostel?.twoShare?.feesPerYear || '',
      threeShareAvailable: !!c.hostel?.threeShare?.available, threeShareFees: c.hostel?.threeShare?.feesPerYear || '',
      fourShareAvailable: !!c.hostel?.fourShare?.available, fourShareFees: c.hostel?.fourShare?.feesPerYear || '',
      phone: c.contact?.phone || '', email: c.contact?.email || '', website: c.contact?.website || '',
      brochureUrl: c.brochureUrl || '', featured: !!c.featured,
    });
    setEditingId(c._id);
    setImageFile(null); setLogoFile(null); setGalleryFiles([]);
    setError('');
    setShowModal(true);
  };

  const toggleProgram = (label) => {
    setForm((f) => ({
      ...f,
      programs: f.programs.includes(label) ? f.programs.filter((p) => p !== label) : [...f.programs, label],
    }));
  };

  // tick / untick a course type (Full Time / Part Time / Online)
  const toggleCourseType = (label) => {
    setForm((f) => ({
      ...f,
      courseTypes: f.courseTypes.includes(label) ? f.courseTypes.filter((t) => t !== label) : [...f.courseTypes, label],
    }));
  };

  // Tick / untick every program in one category
  const toggleWholeCategory = (cat) => {
    const labels = cat.programs.map((p) => p.label);
    setForm((f) => {
      const allOn = labels.every((l) => f.programs.includes(l));
      const rest = f.programs.filter((p) => !labels.includes(p));
      return { ...f, programs: allOn ? rest : [...rest, ...labels] };
    });
  };

  const save = async (e) => {
    e.preventDefault();
    setSaving(true); setError('');
    try {
      const fd = new FormData();
      fd.append('name', form.name);
      fd.append('code', form.code);
      fd.append('location', form.location);
      fd.append('state', form.state);
      fd.append('type', form.type);
      fd.append('area', form.area);
      fd.append('category', form.category === '' ? '0' : form.category); // 0 = not set
      fd.append('courseTypes', form.courseTypes.join(', '));
      if (form.establishedYear) fd.append('establishedYear', form.establishedYear);
      fd.append('affiliatedUniversity', form.affiliatedUniversity);
      fd.append('about', form.about);
      fd.append('description', form.description);
      if (form.rating) fd.append('rating', form.rating);
      if (form.ranking) fd.append('ranking', form.ranking);
      fd.append('accreditations', form.accreditations);
      fd.append('specializations', form.specializations);
      fd.append('facilities', form.facilities);
      fd.append('programs', form.programs.join(', '));
      fd.append('fees', JSON.stringify({
        tuitionAnnual: Number(form.tuitionAnnual) || 0,
        totalCourse: Number(form.totalCourse) || 0,
        applicationFee: Number(form.applicationFee) || 0,
      }));
      fd.append('placements', JSON.stringify({
        highestPackage: Number(form.highestPackage) || 0,
        averagePackage: Number(form.averagePackage) || 0,
        placementPercentage: Number(form.placementPercentage) || 0,
        topRecruiters: form.topRecruiters.split(',').map((s) => s.trim()).filter(Boolean),
      }));
      fd.append('hostel', JSON.stringify({
        available: form.hostelAvailable,
        twoShare: { available: form.twoShareAvailable, feesPerYear: Number(form.twoShareFees) || 0 },
        threeShare: { available: form.threeShareAvailable, feesPerYear: Number(form.threeShareFees) || 0 },
        fourShare: { available: form.fourShareAvailable, feesPerYear: Number(form.fourShareFees) || 0 },
      }));
      fd.append('contact', JSON.stringify({ phone: form.phone, email: form.email, website: form.website }));
      fd.append('brochureUrl', form.brochureUrl);
      fd.append('featured', form.featured);
      if (imageFile) fd.append('image', imageFile);
      if (logoFile) fd.append('logo', logoFile);
      galleryFiles.forEach((f) => fd.append('gallery', f));

      if (editingId) await api.put(`/admin/colleges/${editingId}`, fd, { headers: { 'Content-Type': 'multipart/form-data' } });
      else await api.post('/admin/colleges', fd, { headers: { 'Content-Type': 'multipart/form-data' } });
      setShowModal(false);
      load(page, search, categoryFilter);
    } catch (err) {
      setError(err?.response?.data?.message || 'Could not save this college. Please check the fields and try again.');
    } finally {
      setSaving(false);
    }
  };

  const remove = async (id) => {
    if (!window.confirm('Delete this college? This cannot be undone.')) return;
    await api.delete(`/admin/colleges/${id}`);
    load(page, search, categoryFilter);
  };

  const set = (key) => (e) => {
    const val = e.target.type === 'checkbox' ? e.target.checked : e.target.value;
    setForm((f) => ({ ...f, [key]: val }));
  };

  /* ====================== BULK UPLOAD ====================== */
  const openBulk = () => {
    setBulkFile(null); setBulkResult(null); setBulkError(''); setBulkDuplicates('update'); setBulkImages([]);
    if (bulkInputRef.current) bulkInputRef.current.value = '';
    if (bulkImagesRef.current) bulkImagesRef.current.value = '';
    setShowBulk(true);
  };

  // The template endpoint needs the admin token, so it is fetched through the
  // axios instance (which adds the Authorization header) and saved as a blob.
  const downloadTemplate = async () => {
    setBulkDownloading(true); setBulkError('');
    try {
      const res = await api.get('/admin/colleges/bulk/template', { responseType: 'blob' });
      const url = window.URL.createObjectURL(new Blob([res.data], {
        type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
      }));
      const a = document.createElement('a');
      a.href = url;
      a.download = 'colleges-bulk-upload-template.xlsx';
      document.body.appendChild(a);
      a.click();
      a.remove();
      window.URL.revokeObjectURL(url);
    } catch (err) {
      setBulkError('Could not download the template. Please try again.');
    } finally {
      setBulkDownloading(false);
    }
  };

  const onPickBulkFile = (e) => {
    const f = e.target.files?.[0] || null;
    setBulkResult(null); setBulkError('');
    if (f && !/\.(xlsx|xls|csv)$/i.test(f.name)) {
      setBulkFile(null);
      setBulkError('Please choose an .xlsx, .xls or .csv file.');
      e.target.value = '';
      return;
    }
    if (f && f.size > 5 * 1024 * 1024) {
      setBulkFile(null);
      setBulkError('File is larger than 5 MB. Please split it into smaller files.');
      e.target.value = '';
      return;
    }
    setBulkFile(f);
  };

  const onPickBulkImages = (e) => {
    const list = Array.from(e.target.files || []);
    setBulkResult(null); setBulkError('');
    if (list.length > 200) { setBulkError('Please select at most 200 images per upload.'); e.target.value = ''; setBulkImages([]); return; }
    const tooBig = list.find((x) => x.size > 5 * 1024 * 1024);
    if (tooBig) { setBulkError(`"${tooBig.name}" is larger than 5 MB. Please compress it and select again.`); e.target.value = ''; setBulkImages([]); return; }
    setBulkImages(list);
  };

  const uploadBulk = async () => {
    if (!bulkFile) { setBulkError('Choose the filled Excel file first.'); return; }
    setBulkUploading(true); setBulkError(''); setBulkResult(null);
    try {
      const fd = new FormData();
      fd.append('file', bulkFile);
      bulkImages.forEach((img) => fd.append('images', img));
      fd.append('duplicates', bulkDuplicates);
      const res = await api.post('/admin/colleges/bulk-upload', fd, { headers: { 'Content-Type': 'multipart/form-data' } });
      setBulkResult(res.data);
      setBulkFile(null); setBulkImages([]);
      if (bulkInputRef.current) bulkInputRef.current.value = '';
      if (bulkImagesRef.current) bulkImagesRef.current.value = '';
      setPage(1);
      load(1, search, categoryFilter);
    } catch (err) {
      setBulkError(err?.response?.data?.message || 'Upload failed. Please check the file and try again.');
    } finally {
      setBulkUploading(false);
    }
  };

  const bulkBox = { border: '1px solid #e3e8ef', borderRadius: 12, padding: 16, marginBottom: 16, background: '#f8fafc' };
  const bulkStat = (bg, color) => ({ flex: '1 1 100px', background: bg, color, borderRadius: 10, padding: '10px 12px', textAlign: 'center' });

  return (
    <div>
      <div className="mmc-admin-page-header">
        <div>
          <h1>Manage Colleges</h1>
          <p>One record per college powers the public college hub, compare table and detail page.</p>
        </div>
        <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
          <button className="btn btn-outline" onClick={openBulk}>⬆ Bulk Upload (Excel)</button>
          <button className="btn btn-primary" onClick={openNew}>+ Add College</button>
        </div>
      </div>

      {/* ============ CATEGORY PRICES (editable any time) ============ */}
      <div className="card" style={{ padding: 18, marginBottom: 16 }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 10, flexWrap: 'wrap' }}>
          <div>
            <strong style={{ fontSize: 16 }}>Admission commission by college category (₹)</strong>
            <p style={{ margin: '4px 0 0', fontSize: 13, color: '#5b6b82' }}>
              When an admission is completed, the referrer earns the amount of that college&apos;s category. You can change these any time.
            </p>
          </div>
          <button type="button" className="btn btn-outline" onClick={() => setCatOpen((o) => !o)}>
            {catOpen ? 'Hide' : 'Edit prices'}
          </button>
        </div>

        {catOpen && (
          <form onSubmit={saveCatPrices} style={{ marginTop: 14 }}>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(150px, 1fr))', gap: 12 }}>
              {CATEGORY_OPTIONS.map((n) => (
                <div className="form-group" key={n} style={{ margin: 0 }}>
                  <label>Category {n} (₹)</label>
                  <input
                    type="number" min="0" step="1"
                    value={catPrices[n]}
                    onChange={(e) => setCatPrices({ ...catPrices, [n]: e.target.value })}
                  />
                </div>
              ))}
            </div>
            {catMsg.text && (
              <p style={{ margin: '10px 0 0', fontSize: 14, color: catMsg.type === 'success' ? '#17753c' : '#c0392b' }}>{catMsg.text}</p>
            )}
            <div style={{ marginTop: 12 }}>
              <button className="btn btn-primary" disabled={catSaving}>{catSaving ? 'Saving…' : 'Save category prices'}</button>
            </div>
            <p style={{ margin: '10px 0 0', fontSize: 12, color: '#5b6b82' }}>
              Changes apply to admissions completed from now on. Commission already credited is not changed.
            </p>
          </form>
        )}
      </div>

      <div className="mmc-admin-toolbar" style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
        <input className="mmc-admin-search-input" placeholder="Search colleges..." value={search} onChange={(e) => setSearch(e.target.value)} />
        <select value={categoryFilter} onChange={(e) => setCategoryFilter(e.target.value)}>
          <option value="">All categories</option>
          {CATEGORY_OPTIONS.map((n) => <option key={n} value={n}>Category {n}</option>)}
        </select>
      </div>

      <div className="card">
        {colleges.length === 0 ? <div className="empty-state">No colleges found. Click "+ Add College" or use "Bulk Upload (Excel)" to create the first ones.</div> : (
          <div className="table-wrap">
            <table>
              <thead>
                <tr>
                  <th>College</th><th>Location</th><th>Area</th><th>Category</th><th>Type</th><th>Programs</th><th>Rating</th>
                  <th>Highest Package</th><th>Hostel</th><th>Top Pick</th><th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {colleges.map((c) => (
                  <tr key={c._id}>
                    <td className="mmc-mc-name-cell">
                      <img
                        src={getImageUrl(c.logo) || getImageUrl(c.image) || '/images/MapMyCareer 360 website.png'}
                        alt=""
                        onError={(e) => { e.currentTarget.onerror = null; e.currentTarget.src = '/images/MapMyCareer 360 website.png'; }}
                      />
                      <div>
                        <strong>{c.name}</strong>
                        <span>{c.ranking ? `Rank #${c.ranking}` : '—'}</span>
                      </div>
                    </td>
                    <td>{c.location || '-'}</td>
                    <td>{c.area || <em style={{ color: '#c56200' }}>Not set</em>}</td>
                    <td>
                      {c.category
                        ? <>Category {c.category}<br /><small style={{ color: '#5b6b82' }}>₹{Number(catPrices[c.category] || 0).toLocaleString('en-IN')}</small></>
                        : <em style={{ color: '#c56200' }}>Not set</em>}
                    </td>
                    <td>{c.type}</td>
                    <td>{c.programs?.length ? `${c.programs.length} selected` : <em style={{ color: '#c56200' }}>None</em>}</td>
                    <td>{c.rating ? `★ ${c.rating}` : '-'}</td>
                    <td>{c.placements?.highestPackage ? `₹${c.placements.highestPackage} LPA` : '-'}</td>
                    <td>{c.hostel?.available ? 'Yes' : 'No'}</td>
                    <td>{c.featured ? '⭐' : '-'}</td>
                    <td className="mmc-admin-actions">
                      <button className="mmc-admin-btn-edit" onClick={() => openEdit(c)}>Edit</button>
                      <button className="mmc-admin-btn-delete" onClick={() => remove(c._id)}>Delete</button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
        <AdminPagination pagination={pagination} onPageChange={setPage} />
      </div>

      {/* ================= BULK UPLOAD MODAL ================= */}
      {showBulk && (
        <div className="mmc-admin-modal-backdrop" onClick={() => !bulkUploading && setShowBulk(false)}>
          <div className="mmc-admin-modal" style={{ maxWidth: 640 }} onClick={(e) => e.stopPropagation()}>
            <h3>Bulk Upload Colleges</h3>

            <div style={bulkBox}>
              <strong>Step 1 — Download the template</strong>
              <p style={{ margin: '6px 0 10px', fontSize: 14, color: '#5b6b82' }}>
                The Excel file already has every column header and two sample rows. Fill one college per row,
                delete the sample rows, then save. Only <b>Name</b> and <b>Location</b> are mandatory.
                The <b>Category</b> column takes 1, 2, 3 or 4.
              </p>
              <button type="button" className="btn btn-outline" onClick={downloadTemplate} disabled={bulkDownloading}>
                {bulkDownloading ? 'Preparing…' : '⬇ Download Excel Template'}
              </button>
            </div>

            <div style={bulkBox}>
              <strong>Step 2 — Upload the filled file</strong>
              <div className="form-group" style={{ marginTop: 10 }}>
                <label>Excel file (.xlsx, .xls or .csv, max 5 MB)</label>
                <input ref={bulkInputRef} type="file" accept=".xlsx,.xls,.csv" onChange={onPickBulkFile} disabled={bulkUploading} />
              </div>
              <div className="form-group">
                <label>College images (optional) — select all logos, covers and gallery photos together</label>
                <input ref={bulkImagesRef} type="file" accept="image/*" multiple onChange={onPickBulkImages} disabled={bulkUploading} />
                <small style={{ color: '#5b6b82' }}>
                  {bulkImages.length ? `${bulkImages.length} image(s) selected.` : 'JPG, PNG, WEBP or GIF, max 5 MB each, up to 200.'}{' '}
                  Type each file name in the Excel columns <b>LogoFile</b>, <b>ImageFile</b> or <b>GalleryFiles</b> (e.g. rvce-MapMyCareer 360 website.png).
                </small>
              </div>
              <div className="form-group">
                <label>If a college with the same name already exists</label>
                <select value={bulkDuplicates} onChange={(e) => setBulkDuplicates(e.target.value)} disabled={bulkUploading}>
                  <option value="update">Update it (only the cells I filled in; blanks keep existing data)</option>
                  <option value="skip">Skip it (leave the existing college untouched)</option>
                </select>
              </div>
              <p style={{ margin: 0, fontSize: 13, color: '#5b6b82' }}>
                Image names in Excel must match the selected file names exactly. You can also paste a full https:// image link in those columns.
              </p>
            </div>

            {bulkError && <p className="error-state">{bulkError}</p>}

            {bulkResult && (
              <div style={{ marginBottom: 16 }}>
                <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', marginBottom: 10 }}>
                  <div style={bulkStat('#e8f7ee', '#17753c')}><strong style={{ fontSize: 20 }}>{bulkResult.created}</strong><div style={{ fontSize: 12 }}>Added</div></div>
                  <div style={bulkStat('#e8f1fd', '#1e5fbf')}><strong style={{ fontSize: 20 }}>{bulkResult.updated}</strong><div style={{ fontSize: 12 }}>Updated</div></div>
                  <div style={bulkStat('#f1f3f6', '#4a5668')}><strong style={{ fontSize: 20 }}>{bulkResult.skipped}</strong><div style={{ fontSize: 12 }}>Skipped</div></div>
                  <div style={bulkStat(bulkResult.failed ? '#fdecec' : '#f1f3f6', bulkResult.failed ? '#b42318' : '#4a5668')}><strong style={{ fontSize: 20 }}>{bulkResult.failed}</strong><div style={{ fontSize: 12 }}>Errors</div></div>
                </div>
                {bulkResult.imagesUploaded > 0 && <p style={{ margin: '0 0 8px', fontSize: 13, color: '#17753c' }}>🖼 {bulkResult.imagesUploaded} image(s) attached to colleges.</p>}
                {bulkResult.warnings?.length > 0 && (
                  <div style={{ maxHeight: 120, overflowY: 'auto', border: '1px solid #f1d9a8', background: '#fffaf0', borderRadius: 10, padding: '10px 14px', fontSize: 13, color: '#8a5a00', marginBottom: 10 }}>
                    <strong>Imported, but some images were missing:</strong>
                    <ul style={{ margin: '6px 0 0', paddingLeft: 18 }}>{bulkResult.warnings.map((m, i) => <li key={i}>{m}</li>)}</ul>
                  </div>
                )}
                {bulkResult.unusedImages?.length > 0 && (
                  <p style={{ margin: '0 0 8px', fontSize: 13, color: '#5b6b82' }}>Not used by any row (discarded): {bulkResult.unusedImages.join(', ')}</p>
                )}
                {bulkResult.errors?.length > 0 && (
                  <div style={{ maxHeight: 160, overflowY: 'auto', border: '1px solid #f3c6c6', background: '#fff7f7', borderRadius: 10, padding: '10px 14px', fontSize: 13, color: '#8a1f1f' }}>
                    <strong>These rows were not imported — fix them in Excel and upload again:</strong>
                    <ul style={{ margin: '6px 0 0', paddingLeft: 18 }}>
                      {bulkResult.errors.map((m, i) => <li key={i}>{m}</li>)}
                    </ul>
                    {bulkResult.failed > bulkResult.errors.length && <div style={{ marginTop: 6 }}>…and {bulkResult.failed - bulkResult.errors.length} more.</div>}
                  </div>
                )}
              </div>
            )}

            <div className="mmc-admin-modal-actions">
              <button type="button" className="btn btn-outline" onClick={() => setShowBulk(false)} disabled={bulkUploading}>
                {bulkResult ? 'Close' : 'Cancel'}
              </button>
              <button type="button" className="btn btn-primary" onClick={uploadBulk} disabled={bulkUploading || !bulkFile}>
                {bulkUploading ? 'Uploading…' : 'Upload Colleges'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ================= ADD / EDIT MODAL ================= */}
      {showModal && (
        <div className="mmc-admin-modal-backdrop" onClick={() => setShowModal(false)}>
          <div className="mmc-admin-modal mmc-mc-modal" onClick={(e) => e.stopPropagation()}>
            <h3>{editingId ? 'Edit College' : 'Add College'}</h3>
            <form onSubmit={save}>

              <fieldset className="mmc-mc-fieldset">
                <legend>Basic Info</legend>
                <div className="mmc-mc-grid">
                  <div className="form-group"><label>College Name *</label><input value={form.name} onChange={set('name')} required /></div>
                  <div className="form-group"><label>Code</label><input value={form.code} onChange={set('code')} placeholder="e.g. RVCE" /></div>
                  <div className="form-group"><label>Location (City) *</label><input value={form.location} onChange={set('location')} required /></div>
                  <div className="form-group">
                    <label>Area in Bangalore</label>
                    <select value={form.area} onChange={set('area')}>
                      <option value="">Not set / outside Bangalore</option>
                      {AREA_OPTIONS.map((a) => <option key={a} value={a}>{a} Bangalore</option>)}
                    </select>
                  </div>
                  <div className="form-group">
                    <label>College Category (admission commission)</label>
                    <select value={form.category} onChange={set('category')}>
                      <option value="">Not set</option>
                      {CATEGORY_OPTIONS.map((n) => (
                        <option key={n} value={n}>
                          Category {n} — ₹{Number(catPrices[n] || 0).toLocaleString('en-IN')}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div className="form-group"><label>State</label><input value={form.state} onChange={set('state')} /></div>
                  <div className="form-group">
                    <label>Type</label>
                    <select value={form.type} onChange={set('type')}>
                      <option>Government</option><option>Government-Aided</option><option>Private</option><option>Deemed</option><option>Autonomous</option>
                    </select>
                  </div>
                  <div className="form-group"><label>Established Year</label><input type="number" value={form.establishedYear} onChange={set('establishedYear')} /></div>
                  <div className="form-group"><label>Affiliated University</label><input value={form.affiliatedUniversity} onChange={set('affiliatedUniversity')} /></div>
                  <div className="form-group"><label>Ranking (optional)</label><input type="number" value={form.ranking} onChange={set('ranking')} /></div>
                  <div className="form-group"><label>Rating (0-5)</label><input type="number" step="0.1" min="0" max="5" value={form.rating} onChange={set('rating')} /></div>
                  <div className="form-group mmc-mc-checkbox">
                    <label><input type="checkbox" checked={form.featured} onChange={set('featured')} /> Show as a "Top Pick" (home page slider &amp; colleges page)</label>
                  </div>
                </div>
                <div className="form-group">
                  <label>Course Type (study modes offered)</label>
                  <div className="mmc-mc-prog-list">
                    {COURSE_TYPE_OPTIONS.map((t) => (
                      <label key={t} className="mmc-mc-prog-item">
                        <input type="checkbox" checked={form.courseTypes.includes(t)} onChange={() => toggleCourseType(t)} />
                        {t}
                      </label>
                    ))}
                  </div>
                </div>
                <div className="form-group"><label>Short Description (shown on cards)</label><input value={form.description} onChange={set('description')} placeholder="One line summary" /></div>
                <div className="form-group"><label>About (full description)</label><textarea rows="3" value={form.about} onChange={set('about')} /></div>
              </fieldset>

              <fieldset className="mmc-mc-fieldset">
                <legend>Programs Offered</legend>
                <p className="mmc-mc-hint">
                  Tick what this college offers. Students reach the college from the home page cards
                  ("Choose your area of interest") and the course filters based on these ticks.
                </p>
                {COURSE_CATEGORIES.map((cat) => {
                  const allOn = cat.programs.every((p) => form.programs.includes(p.label));
                  return (
                    <div className="mmc-mc-prog-group" key={cat.id}>
                      <label className="mmc-mc-prog-title">
                        <input type="checkbox" checked={allOn} onChange={() => toggleWholeCategory(cat)} />
                        {cat.emoji} {cat.label}
                      </label>
                      <div className="mmc-mc-prog-list">
                        {cat.programs.map((p) => (
                          <label key={p.id} className="mmc-mc-prog-item">
                            <input type="checkbox" checked={form.programs.includes(p.label)} onChange={() => toggleProgram(p.label)} />
                            {p.label}
                          </label>
                        ))}
                      </div>
                    </div>
                  );
                })}
              </fieldset>

              <fieldset className="mmc-mc-fieldset">
                <legend>Accreditation &amp; Specialization</legend>
                <div className="form-group"><label>Accreditations (comma separated)</label><input value={form.accreditations} onChange={set('accreditations')} placeholder="NAAC A+, NBA Accredited, AICTE Approved" /></div>
                <div className="form-group"><label>Specializations (comma separated)</label><input value={form.specializations} onChange={set('specializations')} placeholder="Computer Science, Marketing, Finance, HR" /></div>
                <div className="form-group"><label>Facilities / Amenities (comma separated)</label><input value={form.facilities} onChange={set('facilities')} placeholder="Library, Labs, Sports Complex, Wi-Fi Campus" /></div>
              </fieldset>

              <fieldset className="mmc-mc-fieldset">
                <legend>Fees</legend>
                <div className="mmc-mc-grid">
                  <div className="form-group"><label>Annual Tuition Fee (₹)</label><input type="number" value={form.tuitionAnnual} onChange={set('tuitionAnnual')} /></div>
                  <div className="form-group"><label>Total Course Fee (₹)</label><input type="number" value={form.totalCourse} onChange={set('totalCourse')} /></div>
                  <div className="form-group"><label>Application Fee (₹)</label><input type="number" value={form.applicationFee} onChange={set('applicationFee')} /></div>
                </div>
              </fieldset>

              <fieldset className="mmc-mc-fieldset">
                <legend>Placements</legend>
                <div className="mmc-mc-grid">
                  <div className="form-group"><label>Highest Package (₹ LPA)</label><input type="number" value={form.highestPackage} onChange={set('highestPackage')} /></div>
                  <div className="form-group"><label>Average Package (₹ LPA)</label><input type="number" value={form.averagePackage} onChange={set('averagePackage')} /></div>
                  <div className="form-group"><label>Placement %</label><input type="number" min="0" max="100" value={form.placementPercentage} onChange={set('placementPercentage')} /></div>
                </div>
                <div className="form-group"><label>Top Recruiters (comma separated)</label><input value={form.topRecruiters} onChange={set('topRecruiters')} placeholder="TCS, Infosys, Amazon" /></div>
              </fieldset>

              <fieldset className="mmc-mc-fieldset">
                <legend>Hostel</legend>
                <div className="form-group mmc-mc-checkbox">
                  <label><input type="checkbox" checked={form.hostelAvailable} onChange={set('hostelAvailable')} /> Hostel available at this college</label>
                </div>
                <div className="mmc-mc-hostel-grid">
                  <div className="mmc-mc-hostel-row">
                    <label className="mmc-mc-checkbox"><input type="checkbox" checked={form.twoShareAvailable} onChange={set('twoShareAvailable')} /> 2-Share</label>
                    <input type="number" placeholder="Fees per year (₹)" value={form.twoShareFees} onChange={set('twoShareFees')} disabled={!form.twoShareAvailable} />
                  </div>
                  <div className="mmc-mc-hostel-row">
                    <label className="mmc-mc-checkbox"><input type="checkbox" checked={form.threeShareAvailable} onChange={set('threeShareAvailable')} /> 3-Share</label>
                    <input type="number" placeholder="Fees per year (₹)" value={form.threeShareFees} onChange={set('threeShareFees')} disabled={!form.threeShareAvailable} />
                  </div>
                  <div className="mmc-mc-hostel-row">
                    <label className="mmc-mc-checkbox"><input type="checkbox" checked={form.fourShareAvailable} onChange={set('fourShareAvailable')} /> 4-Share</label>
                    <input type="number" placeholder="Fees per year (₹)" value={form.fourShareFees} onChange={set('fourShareFees')} disabled={!form.fourShareAvailable} />
                  </div>
                </div>
              </fieldset>

              <fieldset className="mmc-mc-fieldset">
                <legend>Contact &amp; Links</legend>
                <div className="mmc-mc-grid">
                  <div className="form-group"><label>Phone</label><input value={form.phone} onChange={set('phone')} /></div>
                  <div className="form-group"><label>Email</label><input type="email" value={form.email} onChange={set('email')} /></div>
                  <div className="form-group"><label>Website</label><input value={form.website} onChange={set('website')} placeholder="https://" /></div>
                  <div className="form-group"><label>Brochure URL</label><input value={form.brochureUrl} onChange={set('brochureUrl')} placeholder="https://... or /uploads/..." /></div>
                </div>
              </fieldset>

              <fieldset className="mmc-mc-fieldset">
                <legend>Media</legend>
                <div className="mmc-mc-grid">
                  <div className="form-group"><label>Cover / Banner Image</label><input type="file" accept="image/*" onChange={(e) => setImageFile(e.target.files[0])} /></div>
                  <div className="form-group"><label>Logo</label><input type="file" accept="image/*" onChange={(e) => setLogoFile(e.target.files[0])} /></div>
                </div>
                <div className="form-group"><label>Gallery Photos (adds to existing gallery)</label><input type="file" accept="image/*" multiple onChange={(e) => setGalleryFiles(Array.from(e.target.files))} /></div>
              </fieldset>

              {error && <p className="error-state">{error}</p>}
              <div className="mmc-admin-modal-actions">
                <button type="button" className="btn btn-outline" onClick={() => setShowModal(false)}>Cancel</button>
                <button type="submit" className="btn btn-primary" disabled={saving}>{saving ? 'Saving…' : 'Save College'}</button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}