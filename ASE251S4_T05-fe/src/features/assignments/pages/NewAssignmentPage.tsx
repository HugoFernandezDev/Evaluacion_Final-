import React from 'react';
import { useNavigate } from 'react-router-dom';
import { ArrowLeft, Save, UserCheck } from 'lucide-react';
import { CatalogErrorState } from '../../../shared/components/CatalogErrorState';
import { CatalogLoadingState } from '../../../shared/components/CatalogLoadingState';
import { TransactionSuccessCard, type SuccessPalette } from '../../../shared/components/TransactionSuccessCard';
import { formatCurrency } from '../../../shared/utils/formatters';
import { AssignmentDetailTable } from '../components/AssignmentDetailTable';
import { AssignmentHeaderForm } from '../components/AssignmentHeaderForm';
import { useNewAssignment } from '../hooks/useNewAssignment';

const SUCCESS_PALETTE: SuccessPalette = {
  accent: '#0284c7',
  border: '#bae6fd',
  title: '#0369a1',
  code: '#0284c7',
};

export const NewAssignmentPage: React.FC = () => {
  const navigate = useNavigate();
  const {
    activities,
    users,
    loadingCatalogs,
    catalogError,
    loadCatalogs,
    header,
    setHeaderField,
    lines,
    enrichedLines,
    addLine,
    updateLaborCost,
    removeLine,
    totalLaborCost,
    headerErrors,
    attemptedSubmit,
    hasValidationErrors,
    submitting,
    submitError,
    createdAssignment,
    submitAssignment,
    resetForm,
  } = useNewAssignment();

  if (loadingCatalogs) {
    return <CatalogLoadingState message="Cargando catálogos de actividades y personal..." />;
  }

  if (catalogError) {
    return (
      <CatalogErrorState
        title="No se pudieron cargar los catálogos"
        message={catalogError}
        onRetry={() => void loadCatalogs()}
      />
    );
  }

  if (createdAssignment) {
    return (
      <TransactionSuccessCard
        title="¡Asignación de Cuadrilla Registrada con Éxito!"
        codeIntro="Se registró la asignación con código:"
        code={`#ASIG-${String(createdAssignment.id).padStart(3, '0')}`}
        palette={SUCCESS_PALETTE}
        resetLabel="Registrar otra cuadrilla"
        onReset={resetForm}
        listLabel="Ver listado de asignaciones"
        onGoToList={() => navigate('/assignments')}
      >
        <p style={{ margin: '0.25rem 0' }}>
          <strong>Horas Trabajadas:</strong> {createdAssignment.hoursWorked} hrs
        </p>
        <p style={{ margin: '0.25rem 0' }}>
          <strong>Costo Total Cuadrilla:</strong>{' '}
          {formatCurrency(createdAssignment.totalLaborCost)}
        </p>
        <p style={{ margin: '0.25rem 0' }}>
          <strong>Operarios en Cuadrilla:</strong>{' '}
          {createdAssignment.details.length || lines.length} operarios
        </p>
        {createdAssignment.notes && (
          <p style={{ margin: '0.25rem 0' }}>
            <strong>Observación:</strong> {createdAssignment.notes}
          </p>
        )}
      </TransactionSuccessCard>
    );
  }

  return (
    <div className="content-page" style={{ padding: '1.5rem', maxWidth: '1200px', margin: '0 auto' }}>
      <div
        style={{
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          marginBottom: '1.5rem',
          flexWrap: 'wrap',
          gap: '1rem',
        }}
      >
        <div>
          <button
            type="button"
            onClick={() => navigate('/assignments')}
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: '0.4rem',
              background: 'none',
              border: 'none',
              color: '#64748b',
              cursor: 'pointer',
              fontSize: '0.875rem',
              marginBottom: '0.5rem',
              padding: 0,
            }}
          >
            <ArrowLeft size={16} /> Volver a Asignaciones
          </button>
          <h1
            style={{
              fontSize: '1.5rem',
              fontWeight: 700,
              color: '#0f172a',
              display: 'flex',
              alignItems: 'center',
              gap: '0.5rem',
              margin: 0,
            }}
          >
            <UserCheck style={{ color: '#0284c7' }} /> Nueva Asignación de Cuadrilla
            (Transaccional)
          </h1>
          <p style={{ color: '#64748b', fontSize: '0.875rem', marginTop: '0.25rem' }}>
            Asigne operarios activos a una labor de cultivo con costo de mano de obra editable
          </p>
        </div>

        <div style={{ display: 'flex', gap: '0.75rem' }}>
          <button
            type="button"
            className="btn btn-secondary"
            onClick={() => navigate('/assignments')}
            disabled={submitting}
          >
            Cancelar
          </button>
          <button
            type="button"
            className="btn btn-primary"
            onClick={() => void submitAssignment()}
            disabled={submitting}
          >
            <Save size={18} />
            <span>{submitting ? 'Registrando cuadrilla…' : 'Confirmar Asignación'}</span>
          </button>
        </div>
      </div>

      {submitError && (
        <div
          role="alert"
          aria-live="assertive"
          style={{
            padding: '1rem',
            marginBottom: '1.5rem',
            backgroundColor: '#fef2f2',
            border: '1px solid #fecaca',
            borderRadius: '8px',
            color: '#991b1b',
            fontSize: '0.875rem',
          }}
        >
          <strong>Error al registrar la transacción:</strong> {submitError}. Los datos que ingresó
          se han conservado intactos para que pueda corregir o reintentar.
        </div>
      )}

      {attemptedSubmit && hasValidationErrors && (
        <div
          role="alert"
          style={{
            padding: '0.75rem 1rem',
            marginBottom: '1rem',
            backgroundColor: '#fffbeb',
            border: '1px solid #fde68a',
            borderRadius: '8px',
            color: '#92400e',
            fontSize: '0.875rem',
          }}
        >
          Por favor corrija los campos marcados antes de confirmar la asignación.
        </div>
      )}

      <AssignmentHeaderForm
        header={header}
        setHeaderField={setHeaderField}
        errors={headerErrors}
        showErrors={attemptedSubmit}
        activities={activities}
        disabled={submitting}
      />

      <AssignmentDetailTable
        lines={enrichedLines}
        availableUsers={users}
        addLine={addLine}
        updateLaborCost={updateLaborCost}
        removeLine={removeLine}
        totalLaborCost={totalLaborCost}
        showErrors={attemptedSubmit}
        disabled={submitting}
      />
    </div>
  );
};
