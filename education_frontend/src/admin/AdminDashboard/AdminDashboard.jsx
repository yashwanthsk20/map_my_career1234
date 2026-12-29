import React, { useCallback, useEffect, useRef, useState } from 'react';
import api from '../../api/api.js';
import '../AdminCommon.css';

const REFRESH_MS = 5000;

export default function AdminDashboard() {
  const [stats, setStats] = useState(null);
  const [updatedAt, setUpdatedAt] = useState(null);
  const [failed, setFailed] = useState(false);
  const busy = useRef(false);

  const load = useCallback(async () => {
    if (busy.current) return; // don't stack requests on a slow network
    busy.current = true;
    try {
      // the timestamp stops the browser returning a cached copy
      const res = await api.get('/admin/dashboard', { params: { t: Date.now() }, timeout: 15000 });
      setStats(res.data.stats);
      setUpdatedAt(new Date());
      setFailed(false);
    } catch {
      setFailed(true);
    } finally {
      busy.current = false;
    }
  }, []);

  useEffect(() => {
    load();
    const refreshIfVisible = () => { if (!document.hidden) load(); };
    const timer = setInterval(refreshIfVisible, REFRESH_MS);
    document.addEventListener('visibilitychange', refreshIfVisible);
    window.addEventListener('focus', refreshIfVisible);
    return () => {
      clearInterval(timer);
      document.removeEventListener('visibilitychange', refreshIfVisible);
      window.removeEventListener('focus', refreshIfVisible);
    };
  }, [load]);

  return (
    <div>
      <div className="mmc-admin-page-header">
        <div>
          <h1>Dashboard</h1>
          <p>A quick snapshot of MapMyCareer360's activity.</p>
          <small style={{ color: failed ? '#c0392b' : 'var(--mmc-muted)' }}>
            {failed ? 'Could not refresh, retrying. ' : ''}
            {updatedAt ? `Last updated ${updatedAt.toLocaleTimeString('en-IN')}` : ''}
          </small>
        </div>
      </div>

      {!stats ? (
        <div className="loading-state">{failed ? 'Could not load stats.' : 'Loading stats...'}</div>
      ) : (
        <div className="mmc-admin-stats-grid">
          <div className="card mmc-admin-stat"><span>Total Students</span><strong>{stats.studentCount}</strong></div>
          <div className="card mmc-admin-stat"><span>Active Subscriptions</span><strong>{stats.activeSubscriptions}</strong></div>
          <div className="card mmc-admin-stat"><span>Total Assessments Taken</span><strong>{stats.totalAssessments}</strong></div>
          <div className="card mmc-admin-stat"><span>Total Revenue</span><strong>₹{Number(stats.totalRevenue || 0).toLocaleString('en-IN')}</strong></div>
          <div className="card mmc-admin-stat"><span>Pending Referrals</span><strong>{stats.pendingReferrals}</strong></div>
          <div className="card mmc-admin-stat"><span>Open College Enquiries</span><strong>{stats.openCollegeReferrals}</strong></div>
        </div>
      )}

      <div className="card mmc-admin-card">
        <h3>Quick Tips</h3>
        <ul style={{ margin: 0, paddingLeft: 20, color: 'var(--mmc-muted)', fontSize: '0.9rem', lineHeight: 1.8 }}>
          <li>Upload previous-year cutoff data under <strong>Predictor Data → KCET/PGCET Cutoff Data</strong> via Excel for fast bulk import.</li>
          <li>Add colleges under <strong>Catalog → Colleges</strong> before uploading cutoff sheets that reference them (or let the uploader auto-create them by name).</li>
          <li>Update the homepage slider under <strong>Website Content → Slider / Banners</strong>.</li>
        </ul>
      </div>
    </div>
  );
}