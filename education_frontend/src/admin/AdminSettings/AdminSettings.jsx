import React, { useEffect, useState } from 'react';
import api from '../../api/api.js';
import { useAdminAuth } from '../../context/useAdminAuth';
import '../AdminCommon.css';

function Slider({ label, value, onChange }) {
  return (
    <div className="form-group">
      <label>{label}: {value === 0 ? 'default' : `${Math.abs(value)}px ${value < 0 ? 'left' : 'right'}`}</label>
      <input type="range" min={-120} max={60} step={2} value={value}
        onChange={(e) => onChange(Number(e.target.value))} style={{ width: '100%' }} />
    </div>
  );
}

export default function AdminSettings() {
  const { setAdmin } = useAdminAuth();
  const [form, setForm] = useState({ name: '', email: '', password: '' });
  const [savedMsg, setSavedMsg] = useState('');
  const [saving, setSaving] = useState(false);
  const [logo, setLogo] = useState({ logoOffsetDesktop: 0, logoOffsetMobile: 0 });
  const [logoMsg, setLogoMsg] = useState('');
  const [logoSaving, setLogoSaving] = useState(false);
  const [logoLoaded, setLogoLoaded] = useState(false);

  useEffect(() => {
    api.get('/admin/me').then((res) => setForm({ name: res.data.admin.name, email: res.data.admin.email, password: '' }));
    api.get('/site-settings')
      .then((res) => { setLogo(res.data.settings); setLogoLoaded(true); })
      .catch(() => setLogoMsg('Could not load the logo position. Refresh the page.'));
  }, []);

  const save = async (e) => {
    e.preventDefault();
    setSaving(true); setSavedMsg('');
    try {
      const payload = { name: form.name, email: form.email };
      if (form.password) payload.password = form.password;
      const res = await api.put('/admin/me', payload);
      setAdmin(res.data.admin);
      setSavedMsg('Profile updated successfully.');
      setForm({ ...form, password: '' });
    } catch {
      setSavedMsg('Could not update profile.');
    } finally {
      setSaving(false);
    }
  };

  const saveLogo = async (e) => {
    e.preventDefault();
    setLogoSaving(true); setLogoMsg('');
    try {
      const res = await api.put('/admin/site-settings', logo);
      setLogo(res.data.settings);
      setLogoMsg('Logo position saved. Refresh the website to see it.');
    } catch {
      setLogoMsg('Could not save the logo position.');
    } finally {
      setLogoSaving(false);
    }
  };

  return (
    <div>
      <div className="mmc-admin-page-header">
        <div>
          <h1>Admin Settings</h1>
          <p>Update your admin profile, password and logo position.</p>
        </div>
      </div>

      <form className="card mmc-admin-card" onSubmit={save} style={{ maxWidth: 480 }}>
        <div className="form-group"><label>Name</label><input value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} /></div>
        <div className="form-group"><label>Email</label><input type="email" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} /></div>
        <div className="form-group"><label>New Password (leave blank to keep current)</label><input type="password" value={form.password} onChange={(e) => setForm({ ...form, password: e.target.value })} minLength={6} /></div>
        {savedMsg && <p className="mmc-success-msg">{savedMsg}</p>}
        <button className="btn btn-primary" disabled={saving}>{saving ? 'Saving...' : 'Save Changes'}</button>
      </form>

      <form className="card mmc-admin-card" onSubmit={saveLogo} style={{ maxWidth: 480, marginTop: 20 }}>
        <h3>Logo position</h3>
        <p>Slide left or right to move the website header logo.</p>
        <Slider label="Desktop" value={logo.logoOffsetDesktop}
          onChange={(v) => setLogo({ ...logo, logoOffsetDesktop: v })} />
        <Slider label="Mobile" value={logo.logoOffsetMobile}
          onChange={(v) => setLogo({ ...logo, logoOffsetMobile: v })} />
        {logoMsg && <p className="mmc-success-msg">{logoMsg}</p>}
        <button type="button" className="btn btn-secondary" style={{ marginRight: 10 }}
          onClick={() => setLogo({ logoOffsetDesktop: 0, logoOffsetMobile: 0 })}>Reset</button>
        <button className="btn btn-primary" disabled={logoSaving || !logoLoaded}>{logoSaving ? 'Saving...' : 'Save position'}</button>
      </form>
    </div>
  );
}