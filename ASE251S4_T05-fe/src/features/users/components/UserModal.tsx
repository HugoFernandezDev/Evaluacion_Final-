import React, { useId, useRef, useState } from 'react';
import { Modal } from '../../../shared/components/Modal';
import type { SubmitState } from '../../../shared/types/common.types';
import type { User, UserFormData } from '../types/user.types';
import {
  EMPTY_USER_DRAFT,
  type UserDraft,
  validateUserDraft,
} from '../utils/userValidation';
import { DEFAULT_USER_ROLE, USER_ROLE_LABELS, USER_ROLE_OPTIONS } from '../../../shared/constants/roles';
import { fieldErrorProps } from '../../../shared/utils/fieldErrors';

export interface UserModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSave: (data: UserFormData) => Promise<void>;
  initialData?: User | null;
}

function buildInitialDraft(initialData?: User | null): UserDraft {
  if (!initialData) return EMPTY_USER_DRAFT;
  return {
    firstName: initialData.firstName,
    lastName: initialData.lastName,
    email: initialData.email,
    password: '',
    role: initialData.role || DEFAULT_USER_ROLE,
    phone: initialData.phone ?? '',
    birthDate: initialData.birthDate ?? '1995-01-01',
    hireDate: initialData.hireDate ?? '2023-01-01',
  };
}

const UserModalContent: React.FC<Omit<UserModalProps, 'isOpen'>> = ({
  onClose,
  onSave,
  initialData,
}) => {
  const formId = useId();
  const errorId = useId();
  const [draft, setDraft] = useState<UserDraft>(() => buildInitialDraft(initialData));
  const [submitState, setSubmitState] = useState<SubmitState>({ status: 'idle' });
  const [invalidField, setInvalidField] = useState<keyof UserDraft | null>(null);
  const [sourceData, setSourceData] = useState(initialData);
  if (sourceData !== initialData) {
    setSourceData(initialData);
    setDraft(buildInitialDraft(initialData));
    setInvalidField(null);
    setSubmitState({ status: 'idle' });
  }
  const submittingRef = useRef(false);

  const isEditing = Boolean(initialData);
  const isSubmitting = submitState.status === 'submitting';
  const errorMessage = submitState.status === 'error' ? submitState.message : null;

  const handleSubmit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (submittingRef.current) return;

    const validation = validateUserDraft(draft, isEditing);
    if (validation.error || !validation.data) {
      setInvalidField(validation.field ?? null);
      setSubmitState({ status: 'error', message: validation.error ?? 'Datos inválidos.' });
      return;
    }

    submittingRef.current = true;
    setInvalidField(null);
    setSubmitState({ status: 'submitting' });
    try {
      await onSave(validation.data);
      setSubmitState({ status: 'idle' });
      onClose();
    } catch (error: unknown) {
      setSubmitState({
        status: 'error',
        message: error instanceof Error ? error.message : 'Error al guardar el usuario.',
      });
    } finally {
      submittingRef.current = false;
    }
  };

  return (
    <Modal
      isOpen
      onClose={() => {
        if (!isSubmitting) onClose();
      }}
      title={isEditing ? 'Editar Usuario / Personal' : 'Nuevo Usuario / Personal'}
      footer={
        <>
          <button
            type="button"
            className="btn btn-secondary"
            onClick={onClose}
            disabled={isSubmitting}
          >
            Cancelar
          </button>
          <button
            type="submit"
            form={formId}
            className="btn btn-primary"
            disabled={isSubmitting}
            id="btn-save-user"
          >
            {isSubmitting ? 'Guardando...' : isEditing ? 'Actualizar' : 'Crear Usuario'}
          </button>
        </>
      }
    >
      <form id={formId} onSubmit={handleSubmit} noValidate aria-busy={isSubmitting}>
        <p className="sr-only" role="status" aria-live="polite">
          {isSubmitting ? 'Guardando cambios, espere...' : ''}
        </p>
        {errorMessage && (
          <div
            id={errorId}
            role="alert"
            aria-live="assertive"
            style={{
              padding: '8px 12px',
              borderRadius: 6,
              background: '#fee2e2',
              border: '1px solid #f87171',
              color: '#991b1b',
              fontSize: '0.85rem',
              marginBottom: 14,
            }}
          >
            {errorMessage}
          </div>
        )}

        <div className="form-row" style={{ marginBottom: 14 }}>
          <div className="form-group">
            <label className="form-label" htmlFor="input-user-first-name">
              Nombres *
            </label>
            <input
              type="text"
              className="form-control"
              value={draft.firstName}
              onChange={(event) => setDraft({ ...draft, firstName: event.target.value })}
              placeholder="Ej: Carlos"
              required
              {...fieldErrorProps(invalidField, 'firstName', errorId)}
              id="input-user-first-name"
            />
          </div>

          <div className="form-group">
            <label className="form-label" htmlFor="input-user-last-name">
              Apellidos *
            </label>
            <input
              type="text"
              className="form-control"
              value={draft.lastName}
              onChange={(event) => setDraft({ ...draft, lastName: event.target.value })}
              placeholder="Ej: Mendoza Ramos"
              required
              {...fieldErrorProps(invalidField, 'lastName', errorId)}
              id="input-user-last-name"
            />
          </div>
        </div>

        <div className="form-row" style={{ marginBottom: 14 }}>
          <div className="form-group">
            <label className="form-label" htmlFor="input-user-email">
              Correo Institucional *
            </label>
            <input
              type="email"
              className="form-control"
              value={draft.email}
              onChange={(event) => setDraft({ ...draft, email: event.target.value })}
              placeholder="carlos.mendoza@agropacayales.com"
              required
              {...fieldErrorProps(invalidField, 'email', errorId)}
              id="input-user-email"
            />
          </div>

          <div className="form-group">
            <label className="form-label" htmlFor="select-user-role">
              Rol Asignado *
            </label>
            <select
              className="form-control"
              value={draft.role}
              onChange={(event) => setDraft({ ...draft, role: event.target.value })}
              id="select-user-role"
              {...fieldErrorProps(invalidField, 'role', errorId)}
            >
              {USER_ROLE_OPTIONS.map((role) => (
                <option key={role} value={role}>
                  {USER_ROLE_LABELS[role]}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div className="form-group" style={{ marginBottom: 14 }}>
          <label className="form-label" htmlFor="input-user-password">
            {isEditing ? 'Nueva Contraseña (opcional)' : 'Contraseña de Acceso *'}
          </label>
          <input
            type="password"
            className="form-control"
            value={draft.password}
            onChange={(event) => setDraft({ ...draft, password: event.target.value })}
            placeholder={isEditing ? 'Dejar vacío para mantener la actual' : 'Mínimo 6 caracteres'}
            minLength={6}
            required={!isEditing}
            autoComplete="new-password"
            {...fieldErrorProps(invalidField, 'password', errorId)}
            id="input-user-password"
          />
        </div>

        <div className="form-row" style={{ marginBottom: 14 }}>
          <div className="form-group">
            <label className="form-label" htmlFor="input-user-birth-date">
              Fecha de Nacimiento
            </label>
            <input
              type="date"
              className="form-control"
              value={draft.birthDate}
              onChange={(event) => setDraft({ ...draft, birthDate: event.target.value })}
              id="input-user-birth-date"
              {...fieldErrorProps(invalidField, 'birthDate', errorId)}
            />
          </div>

          <div className="form-group">
            <label className="form-label" htmlFor="input-user-hire-date">
              Fecha de Contratación
            </label>
            <input
              type="date"
              className="form-control"
              value={draft.hireDate}
              onChange={(event) => setDraft({ ...draft, hireDate: event.target.value })}
              id="input-user-hire-date"
              {...fieldErrorProps(invalidField, 'hireDate', errorId)}
            />
          </div>
        </div>
      </form>
    </Modal>
  );
};

export const UserModal: React.FC<UserModalProps> = ({ isOpen, ...props }) => {
  if (!isOpen) return null;
  return <UserModalContent key={props.initialData?.id ?? 'new'} {...props} />;
};
