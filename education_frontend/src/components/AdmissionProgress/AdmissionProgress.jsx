import React, { useEffect, useState } from 'react';
import api from '../../api/api.js';

const STEPS = [
  { id: 'application_done', label: 'Application done', at: 'applicationDoneAt' },
  { id: 'ninety_done', label: '90% done', at: 'ninetyDoneAt' },
  { id: 'admitted', label: 'Admission completed', at: 'admittedAt' },
];
const ORDER = ['none', 'application_done', 'ninety_done', 'admitted'];

export default function AdmissionProgress() {
  const [a, setA] = useState(null);

  useEffect(() => {
    api.get('/students/admission').then((res) => setA(res.data.admission)).catch(() => {});
  }, []);

  if (!a || a.status === 'none') return null;
  const reached = ORDER.indexOf(a.status);
  const complete = a.status === 'admitted';

  return (
    <div style={{ background: '#fff', border: '1px solid #dbe6f3', borderRadius: 16, padding: 20, margin: '16px 0' }}>
      <h3 style={{ margin: '0 0 4px' }}>{complete ? '🎉 Your admission is completed' : 'Your admission progress'}</h3>
      {(a.college || a.course) && (
        <p style={{ margin: '0 0 14px', color: '#5b6b82' }}>{[a.college, a.course].filter(Boolean).join(' · ')}</p>
      )}
      <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
        {STEPS.map((s, i) => {
          const done = reached >= i + 1;
          return (
            <div key={s.id} style={{
              flex: '1 1 150px', padding: '12px 14px', borderRadius: 12,
              background: done ? '#e8f7ee' : '#f1f3f6', color: done ? '#17753c' : '#7a8799',
              border: `1px solid ${done ? '#b9e5c8' : '#e3e8ef'}`,
            }}>
              <strong>{done ? '✓ ' : ''}{s.label}</strong>
              {done && a[s.at] && (<><br /><small>{new Date(a[s.at]).toLocaleDateString('en-IN')}</small></>)}
            </div>
          );
        })}
      </div>
    </div>
  );
}