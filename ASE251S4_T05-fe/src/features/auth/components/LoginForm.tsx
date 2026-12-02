import React, { useId, useRef, useState } from 'react';
import { Lock, Mail, ArrowRight, ShieldCheck, Leaf } from 'lucide-react';
import type { SubmitState } from '../../../shared/types/common.types';
import { useAuth } from '../hooks/useAuth';
import { fieldErrorProps } from '../../../shared/utils/fieldErrors';

type LoginField = 'email' | 'password';

export interface LoginFormProps {
  onSuccess?: () => void;
  sessionNotice?: string | null;
}

export const LoginForm: React.FC<LoginFormProps> = ({ onSuccess, sessionNotice }) => {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [submitState, setSubmitState] = useState<SubmitState>({ status: 'idle' });
  // Credential errors from the server cannot tell which field is wrong, so both are flagged.
  const [invalidFields, setInvalidFields] = useState<ReadonlyArray<LoginField>>([]);
  const submittingRef = useRef(false);

  const emailId = useId();
  const passwordId = useId();
  const errorId = useId();

  const { login } = useAuth();
  const isSubmitting = submitState.status === 'submitting';
  const errorMessage = submitState.status === 'error' ? submitState.message : null;

  const handleSubmit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (submittingRef.current || isSubmitting) return;

    const trimmedEmail = email.trim();
    if (!trimmedEmail || !trimmedEmail.includes('@')) {
      setInvalidFields(['email']);
      setSubmitState({ status: 'error', message: 'Ingrese un correo corporativo válido.' });
      return;
    }
    if (!password) {
      setInvalidFields(['password']);
      setSubmitState({ status: 'error', message: 'Ingrese su contraseña para continuar.' });
      return;
    }

    submittingRef.current = true;
    setInvalidFields([]);
    setSubmitState({ status: 'submitting' });

    try {
      await login(trimmedEmail, password);
      setSubmitState({ status: 'success', message: 'Sesión iniciada correctamente.' });
      onSuccess?.();
    } catch (error: unknown) {
      const message =
        error instanceof Error ? error.message : 'No se pudo iniciar sesión. Intente nuevamente.';
      setInvalidFields(['email', 'password']);
      setSubmitState({ status: 'error', message });
    } finally {
      submittingRef.current = false;
    }
  };

  return (
    <div className="login-card-container">
      <div className="login-brand-header">
        <div className="login-logo-circle">
          <Leaf size={28} color="#059669" />
        </div>
        <h2 className="login-title">Acceso Institucional</h2>
        <p className="login-subtitle">Ingrese sus credenciales de empleado de AgroPacayales S.A.C.</p>
      </div>

      {sessionNotice && !errorMessage && (
        <div role="status" aria-live="polite" className="login-alert-danger">
          <span>{sessionNotice}</span>
        </div>
      )}

      {errorMessage && (
        <div id={errorId} role="alert" aria-live="assertive" className="login-alert-danger">
          <span>{errorMessage}</span>
        </div>
      )}

      <form onSubmit={handleSubmit} className="login-form" noValidate>
        <div className="form-group-field">
          <label htmlFor={emailId}>Correo Corporativo</label>
          <div className="input-with-icon">
            <Mail size={18} className="field-icon" aria-hidden="true" />
            <input
              type="email"
              id={emailId}
              value={email}
              onChange={(event) => {
                setEmail(event.target.value);
                if (submitState.status === 'error') {
                  setSubmitState({ status: 'idle' });
                  setInvalidFields([]);
                }
              }}
              placeholder="usuario@agropacayales.pe"
              autoComplete="email"
              {...fieldErrorProps(invalidFields.includes('email') ? 'email' : null, 'email', errorId)}
              disabled={isSubmitting}
              required
            />
          </div>
        </div>

        <div className="form-group-field">
          <label htmlFor={passwordId}>Contraseña del Sistema</label>
          <div className="input-with-icon">
            <Lock size={18} className="field-icon" aria-hidden="true" />
            <input
              type="password"
              id={passwordId}
              value={password}
              onChange={(event) => {
                setPassword(event.target.value);
                if (submitState.status === 'error') {
                  setSubmitState({ status: 'idle' });
                  setInvalidFields([]);
                }
              }}
              placeholder="••••••••••••"
              autoComplete="current-password"
              {...fieldErrorProps(invalidFields.includes('password') ? 'password' : null, 'password', errorId)}
              disabled={isSubmitting}
              required
            />
          </div>
        </div>

        <button
          type="submit"
          disabled={isSubmitting}
          aria-busy={isSubmitting}
          className="btn-login-submit"
          id="btn-login"
        >
          {isSubmitting ? (
            <span>Validando sesión...</span>
          ) : (
            <>
              <span>Ingresar al Sistema</span>
              <ArrowRight size={18} />
            </>
          )}
        </button>
      </form>

      <div className="login-security-footer">
        <ShieldCheck size={16} color="#059669" />
        <span>Conexión segura autenticada mediante token JWT</span>
      </div>
    </div>
  );
};
