import React from 'react';
import { CheckCircle2 } from 'lucide-react';

export interface SuccessPalette {
  accent: string;
  border: string;
  title: string;
  code: string;
}

export interface TransactionSuccessCardProps {
  title: string;
  codeIntro: string;
  code: string;
  palette: SuccessPalette;
  resetLabel: string;
  onReset: () => void;
  listLabel: string;
  onGoToList: () => void;
  children: React.ReactNode;
}

/** Confirms a saved transaction with its code, a summary and the next actions. */
export const TransactionSuccessCard: React.FC<TransactionSuccessCardProps> = ({
  title,
  codeIntro,
  code,
  palette,
  resetLabel,
  onReset,
  listLabel,
  onGoToList,
  children,
}) => (
  <div className="content-page" style={{ padding: '2rem' }}>
    <div
      role="status"
      style={{
        maxWidth: '640px',
        margin: '2rem auto',
        background: '#fff',
        borderRadius: '12px',
        padding: '2rem',
        border: `1px solid ${palette.border}`,
        textAlign: 'center',
        boxShadow: '0 4px 6px -1px rgba(0,0,0,0.05)',
      }}
    >
      <CheckCircle2 size={56} style={{ color: palette.accent, margin: '0 auto 1rem' }} />
      <h2 style={{ fontSize: '1.5rem', fontWeight: 700, color: palette.title, marginBottom: '0.5rem' }}>
        {title}
      </h2>
      <p style={{ color: '#374151', fontSize: '0.95rem', marginBottom: '1.25rem' }}>
        {codeIntro}{' '}
        <strong style={{ fontFamily: 'monospace', color: palette.code }}>{code}</strong>
      </p>

      <div
        style={{
          backgroundColor: '#f8fafc',
          borderRadius: '8px',
          padding: '1rem',
          textAlign: 'left',
          marginBottom: '1.5rem',
          fontSize: '0.875rem',
          border: '1px solid #e2e8f0',
        }}
      >
        {children}
      </div>

      <div style={{ display: 'flex', justifyContent: 'center', gap: '1rem', flexWrap: 'wrap' }}>
        <button type="button" className="btn btn-secondary" onClick={onReset}>
          {resetLabel}
        </button>
        <button type="button" className="btn btn-primary" onClick={onGoToList}>
          {listLabel}
        </button>
      </div>
    </div>
  </div>
);
