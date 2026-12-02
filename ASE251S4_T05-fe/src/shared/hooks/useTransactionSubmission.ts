import { useCallback, useRef, useState } from 'react';
import type { SubmitState } from '../types/common.types';

export interface SubmissionMessages {
  success: string;
  fallbackError: string;
}

export interface SubmissionOptions {
  /** Reloads the data affected by the transaction before the success is announced. */
  refreshAfterSuccess?: () => Promise<unknown>;
}

/** Sends one transaction at a time and keeps the saved record or the server error. */
export function useTransactionSubmission<TPayload, TResult>(
  sendTransaction: (payload: TPayload) => Promise<TResult>,
  messages: SubmissionMessages,
  options: SubmissionOptions = {},
) {
  const [submitState, setSubmitState] = useState<SubmitState>({ status: 'idle' });
  const [createdRecord, setCreatedRecord] = useState<TResult | null>(null);
  // A ref blocks a second click before React re-renders the disabled button.
  const submittingRef = useRef(false);

  const submit = useCallback(
    async (buildPayload: () => TPayload) => {
      if (submittingRef.current) return;
      submittingRef.current = true;
      setSubmitState({ status: 'submitting' });
      try {
        const saved = await sendTransaction(buildPayload());
        if (options.refreshAfterSuccess) {
          await options.refreshAfterSuccess().catch(() => undefined);
        }
        setCreatedRecord(saved);
        setSubmitState({ status: 'success', message: messages.success });
      } catch (error: unknown) {
        setSubmitState({
          status: 'error',
          message: error instanceof Error ? error.message : messages.fallbackError,
        });
      } finally {
        submittingRef.current = false;
      }
    },
    [sendTransaction, messages, options],
  );

  const resetSubmission = useCallback(() => {
    setSubmitState({ status: 'idle' });
    setCreatedRecord(null);
  }, []);

  return {
    submit,
    resetSubmission,
    createdRecord,
    submitting: submitState.status === 'submitting',
    submitError: submitState.status === 'error' ? submitState.message : null,
  };
}
