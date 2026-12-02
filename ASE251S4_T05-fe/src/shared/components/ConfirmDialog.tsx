import React, { useState } from 'react';
import { AlertTriangle } from 'lucide-react';
import type { SubmitState } from '../types/common.types';
import { Modal } from './Modal';

export interface ConfirmDialogProps {
  isOpen: boolean;
  onClose: () => void;
  onConfirm: () => Promise<void> | void;
  title: string;
  message: string;
  confirmText?: string;
  cancelText?: string;
  isDanger?: boolean;
}

const ConfirmDialogContent: React.FC<Omit<ConfirmDialogProps, 'isOpen'>> = ({
  onClose,
  onConfirm,
  title,
  message,
  confirmText = 'Confirmar',
  cancelText = 'Cancelar',
  isDanger = true,
}) => {
  const [submitState, setSubmitState] = useState<SubmitState>({ status: 'idle' });
  const isSubmitting = submitState.status === 'submitting';

  const handleConfirm = async () => {
    if (isSubmitting) return;
    setSubmitState({ status: 'submitting' });
    try {
      await onConfirm();
      setSubmitState({ status: 'idle' });
      onClose();
    } catch (error: unknown) {
      const errorMessage =
        error instanceof Error ? error.message : 'No se pudo completar la operación.';
      setSubmitState({ status: 'error', message: errorMessage });
    }
  };

  return (
    <Modal
      isOpen
      onClose={() => {
        if (!isSubmitting) onClose();
      }}
      title={title}
      footer={
        <>
          <button
            type="button"
            className="btn btn-secondary"
            onClick={onClose}
            disabled={isSubmitting}
          >
            {cancelText}
          </button>
          <button
            type="button"
            className={`btn ${isDanger ? 'btn-danger' : 'btn-primary'}`}
            onClick={handleConfirm}
            disabled={isSubmitting}
          >
            {isSubmitting ? 'Procesando...' : confirmText}
          </button>
        </>
      }
    >
      <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
        <div style={{ display: 'flex', gap: 16, alignItems: 'flex-start' }}>
          <div
            style={{
              padding: 10,
              borderRadius: '50%',
              background: isDanger ? 'rgba(244, 63, 94, 0.15)' : 'rgba(16, 185, 129, 0.15)',
              color: isDanger ? 'var(--accent-rose)' : 'var(--emerald-400)',
            }}
          >
            <AlertTriangle size={24} />
          </div>
          <div>
            <p style={{ color: 'var(--text-primary)', fontSize: '0.95rem', lineHeight: 1.5 }}>
              {message}
            </p>
          </div>
        </div>

        {submitState.status === 'error' && (
          <div
            role="alert"
            aria-live="assertive"
            style={{
              padding: '10px 12px',
              borderRadius: 8,
              background: '#fee2e2',
              border: '1px solid #f87171',
              color: '#991b1b',
              fontSize: '0.88rem',
            }}
          >
            {submitState.message}
          </div>
        )}
      </div>
    </Modal>
  );
};

export const ConfirmDialog: React.FC<ConfirmDialogProps> = ({ isOpen, ...props }) => {
  if (!isOpen) return null;
  return <ConfirmDialogContent key={`${props.title}-${props.message}`} {...props} />;
};
