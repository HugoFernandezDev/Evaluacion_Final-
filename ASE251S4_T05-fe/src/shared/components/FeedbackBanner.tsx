import React from 'react';
import { AlertCircle, CheckCircle2, RefreshCw, X } from 'lucide-react';

export interface FeedbackBannerProps {
  tone: 'error' | 'success';
  message: string;
  onRetry?: () => void;
  onDismiss?: () => void;
}

export const FeedbackBanner: React.FC<FeedbackBannerProps> = ({
  tone,
  message,
  onRetry,
  onDismiss,
}) => {
  const isError = tone === 'error';

  return (
    <div
      role={isError ? 'alert' : 'status'}
      aria-live={isError ? 'assertive' : 'polite'}
      style={{
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'space-between',
        gap: 12,
        padding: '12px 16px',
        marginBottom: 16,
        borderRadius: 8,
        background: isError ? '#fee2e2' : '#ecfdf5',
        border: `1px solid ${isError ? '#f87171' : '#34d399'}`,
        color: isError ? '#991b1b' : '#065f46',
        fontSize: '0.9rem',
      }}
    >
      <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
        {isError ? <AlertCircle size={18} /> : <CheckCircle2 size={18} />}
        <span>{message}</span>
      </div>
      <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
        {onRetry && (
          <button type="button" className="btn btn-secondary" onClick={onRetry}>
            <RefreshCw size={14} />
            <span>Reintentar</span>
          </button>
        )}
        {onDismiss && (
          <button
            type="button"
            className="btn-icon"
            onClick={onDismiss}
            aria-label="Cerrar notificación"
          >
            <X size={16} />
          </button>
        )}
      </div>
    </div>
  );
};
