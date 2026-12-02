import React from 'react';
import { CropGrowthVisualizer } from '../../features/crops/components/CropGrowthVisualizer';
import { useFieldRecords } from '../../features/field-records/hooks/useFieldRecords';
import type { GrowthPreviewSubject } from '../../shared/types/growthPreview.types';

interface CropGrowthPreviewProps {
  subject: GrowthPreviewSubject;
  onClose: () => void;
}

/** Joins the crops visualizer with the field records it reads; only the app shell knows both features. */
export const CropGrowthPreview: React.FC<CropGrowthPreviewProps> = ({ subject, onClose }) => {
  const { fieldRecords } = useFieldRecords();
  return (
    <CropGrowthVisualizer
      cropName={subject.cropName}
      variety={subject.variety}
      plotId={subject.plotLabel}
      plantingDate={subject.plantingDate}
      fieldRecords={fieldRecords}
      isModal
      onClose={onClose}
    />
  );
};

