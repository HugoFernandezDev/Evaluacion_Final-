import React from 'react';

export interface NewHarvestAlertsProps {
  submitError: string | null;
  showValidationWarning: boolean;
}

export const NewHarvestAlerts: React.FC<NewHarvestAlertsProps> = ({
  submitError,
  showValidationWarning,
}) => (
  <>
    {submitError && (
      <div
        role="alert"
        aria-live="assertive"
        className="transaction-alert transaction-alert--error"
      >
        <strong>Error al registrar la transacción:</strong> {submitError}. Los datos que ingresó se
        han conservado intactos para que pueda corregir o reintentar.
      </div>
    )}
    {showValidationWarning && (
      <div role="alert" className="transaction-alert transaction-alert--warning">
        Por favor corrija los campos marcados antes de confirmar la cosecha.
      </div>
    )}
  </>
);
