import React from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../../context/useAuth.js';

// Takes a logged-in student back to Dashboard > Career Tools
export default function BackToTools() {
  const { student } = useAuth();
  const navigate = useNavigate();
  if (!student) return null;

  return (
    <div style={{ marginBottom: 20 }}>
      <button
        type="button"
        onClick={() => navigate('/dashboard?tab=tools')}
        style={{
          padding: '9px 18px', borderRadius: 999, cursor: 'pointer',
          border: '1px solid var(--mmc-blue)', background: '#fff',
          color: 'var(--mmc-blue)', font: 'inherit', fontWeight: 700, fontSize: '0.88rem',
        }}
      >
        &larr; Back to Career Tools
      </button>
    </div>
  );
}
