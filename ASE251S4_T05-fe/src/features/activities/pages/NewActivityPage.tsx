import React from 'react';
import { useNavigate } from 'react-router-dom';
import { ArrowLeft, Save, Wrench } from 'lucide-react';
import { CatalogErrorState } from '../../../shared/components/CatalogErrorState';
import { CatalogLoadingState } from '../../../shared/components/CatalogLoadingState';
import { TransactionSuccessCard, type SuccessPalette } from '../../../shared/components/TransactionSuccessCard';
import { formatCurrency } from '../../../shared/utils/formatters';
import { ActivityDetailTable } from '../components/ActivityDetailTable';
import { ActivityHeaderForm } from '../components/ActivityHeaderForm';
import { useNewActivity } from '../hooks/useNewActivity';

const SUCCESS_PALETTE: SuccessPalette = {
  accent: '#16a34a',
  border: '#bbf7d0',
  title: '#14532d',
  code: '#15803d',
};

export const NewActivityPage: React.FC = () => {
  const navigate = useNavigate();
  const {
    crops,
    supplies,
    loadingCatalogs,
    catalogError,
    loadCatalogs,
    header,
    setHeaderField,
    enrichedLines,
    addLine,
    updateQuantity,
    removeLine,
    totalCost,
    headerErrors,
    attemptedSubmit,
    hasValidationErrors,
    submitting,
    submitError,
    createdActivity,
    submitActivity,
    resetForm,
  } = useNewActivity();

  if (loadingCatalogs) {
    return <CatalogLoadingState message="Cargando catálogos de cultivos e insumos..." />;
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

  if (createdActivity) {
    return (
      <TransactionSuccessCard
        title="¡Labor de Campo Registrada con Éxito!"
        codeIntro="Se registró la labor con código:"
        code={`#ACT-${String(createdActivity.id).padStart(3, '0')}`}
        palette={SUCCESS_PALETTE}
        resetLabel="Registrar otra labor"
        onReset={resetForm}
        listLabel="Ver listado de labores"
        onGoToList={() => navigate('/activities')}
      >
        <p style={{ margin: '0.25rem 0' }}>
          <strong>Tipo:</strong> {createdActivity.activityType}
        </p>
        {createdActivity.cropName && (
          <p style={{ margin: '0.25rem 0' }}>
            <strong>Cultivo:</strong> {createdActivity.cropName}
          </p>
        )}
        <p style={{ margin: '0.25rem 0' }}>
          <strong>Costo Total Insumos:</strong> {formatCurrency(createdActivity.totalCost)}
        </p>
        <p style={{ margin: '0.25rem 0' }}>
          <strong>Insumos asignados:</strong> {createdActivity.details.length} ítems
        </p>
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
            onClick={() => navigate('/activities')}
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
            <ArrowLeft size={16} /> Volver a Labores de Campo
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
            <Wrench style={{ color: '#16a34a' }} /> Nueva Labor de Campo (Transaccional)
          </h1>
          <p style={{ color: '#64748b', fontSize: '0.875rem', marginTop: '0.25rem' }}>
            Registre una labor agrícola con insumos consumidos descontados contra stock
          </p>
        </div>

        <div style={{ display: 'flex', gap: '0.75rem' }}>
          <button
            type="button"
            className="btn btn-secondary"
            onClick={() => navigate('/activities')}
            disabled={submitting}
          >
            Cancelar
          </button>
          <button
            type="button"
            className="btn btn-primary"
            onClick={() => void submitActivity()}
            disabled={submitting}
          >
            <Save size={18} />
            <span>{submitting ? 'Registrando labor…' : 'Confirmar Registro'}</span>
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
          Por favor corrija los campos marcados antes de confirmar la transacción.
        </div>
      )}

      <ActivityHeaderForm
        header={header}
        setHeaderField={setHeaderField}
        errors={headerErrors}
        showErrors={attemptedSubmit}
        crops={crops}
        disabled={submitting}
      />

      <ActivityDetailTable
        lines={enrichedLines}
        availableSupplies={supplies}
        addLine={addLine}
        updateQuantity={updateQuantity}
        removeLine={removeLine}
        totalCost={totalCost}
        showErrors={attemptedSubmit}
        disabled={submitting}
      />
    </div>
  );
};
