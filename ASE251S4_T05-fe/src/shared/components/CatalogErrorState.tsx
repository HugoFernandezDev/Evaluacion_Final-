import React from 'react';
import { AlertTriangle } from 'lucide-react';

export interface CatalogErrorStateProps {
  title: string;
  message: string;
  onRetry: () => void;
}

export const CatalogErrorState: React.FC<CatalogErrorStateProps> = ({ title, message, onRetry }) => (
  <div className="content-page" style={{ padding: '2rem' }}>
    <div
      role="alert"
      style={{
        backgroundColor: '#fef2f2',
        border: '1px solid #fecaca',
        borderRadius: '8px',
        padding: '1.5rem',
        color: '#991b1b',
        maxWidth: '600px',
        margin: '0 auto',
        textAlign: 'center',
      }}
    >
      <AlertTriangle size={36} style={{ margin: '0 auto 0.75rem' }} />
      <h2 style={{ fontSize: '1.25rem', fontWeight: 600, marginBottom: '0.5rem' }}>{title}</h2>
      <p style={{ fontSize: '0.875rem', marginBottom: '1rem' }}>{message}</p>
      <button type="button" className="btn btn-danger" onClick={onRetry}>
        Reintentar
      </button>
    </div>
  </div>
);
