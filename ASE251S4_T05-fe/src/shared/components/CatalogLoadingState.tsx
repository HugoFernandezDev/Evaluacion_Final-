import React from 'react';
import { RefreshCw } from 'lucide-react';

export interface CatalogLoadingStateProps {
  message: string;
}

export const CatalogLoadingState: React.FC<CatalogLoadingStateProps> = ({ message }) => (
  <div className="content-page" style={{ padding: '2rem', textAlign: 'center' }}>
    <div
      role="status"
      style={{ display: 'inline-flex', alignItems: 'center', gap: '0.75rem', color: '#64748b' }}
    >
      <RefreshCw className="animate-spin" size={24} />
      <span>{message}</span>
    </div>
  </div>
);
