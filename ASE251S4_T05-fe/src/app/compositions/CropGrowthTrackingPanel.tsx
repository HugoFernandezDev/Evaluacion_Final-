import React, { useState } from 'react';
import { Sprout } from 'lucide-react';
import { CropGrowthVisualizer } from '../../features/crops/components/CropGrowthVisualizer';
import { useCrops } from '../../features/crops/hooks/useCrops';
import { useFieldRecords } from '../../features/field-records/hooks/useFieldRecords';

/** Dashboard panel that follows the phenological cycle of the crop picked by the user. */
export const CropGrowthTrackingPanel: React.FC = () => {
  const { crops: allCrops, loading, loadError } = useCrops();
  const crops = allCrops.filter((crop) => crop.active);
  const { fieldRecords } = useFieldRecords();
  const [selectedCropId, setSelectedCropId] = useState('');

  const currentCrop = crops.find((crop) => String(crop.id) === selectedCropId) ?? crops[0] ?? null;

  const renderBody = () => {
    if (currentCrop) {
      return (
        <CropGrowthVisualizer
          cropName={currentCrop.name}
          variety={currentCrop.variety}
          plotId={currentCrop.plotName || currentCrop.plotId}
          plantingDate={currentCrop.plantingDate}
          fieldRecords={fieldRecords}
          isModal={false}
          hideTopHeader
        />
      );
    }
    if (loading) {
      return <p className="growth-tracking-state">Consultando cultivos de campo desde la base de datos...</p>;
    }
    if (loadError) {
      return (
        <p className="growth-tracking-state" role="alert">
          No se pudieron cargar los cultivos: {loadError}
        </p>
      );
    }
    return <p className="growth-tracking-state">No hay cultivos registrados en el sistema.</p>;
  };

  return (
    <div className="card growth-tracking-card">
      <div className="growth-tracking-header">
        <div className="growth-tracking-heading">
          <Sprout size={22} color="var(--emerald-vibrant)" />
          <div>
            <h3>Seguimiento del Ciclo Fenológico y Bitácora de Campo</h3>
            <p>
              Evolución biológica estimada desde la siembra y recomendaciones técnicas de inspección
              presencial
            </p>
          </div>
        </div>

        <div className="growth-tracking-selector">
          <label htmlFor="dashboard-crop-selector">Cultivo en Fundo:</label>
          <select
            id="dashboard-crop-selector"
            value={currentCrop ? String(currentCrop.id) : ''}
            onChange={(event) => setSelectedCropId(event.target.value)}
          >
            {crops.length > 0 ? (
              crops.map((crop) => (
                <option key={crop.id} value={String(crop.id)}>
                  {crop.name} {crop.variety ? `(${crop.variety})` : ''} — Parcela{' '}
                  {crop.plotName || crop.plotId}
                </option>
              ))
            ) : (
              <option value="">Cargando cultivos desde base de datos...</option>
            )}
          </select>
        </div>
      </div>

      {renderBody()}
    </div>
  );
};
