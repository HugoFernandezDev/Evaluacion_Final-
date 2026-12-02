import type { ReactNode } from 'react';

/** Neutral description of the crop whose growth cycle a page wants to show. */
export interface GrowthPreviewSubject {
  cropName: string;
  variety?: string;
  plotLabel?: string;
  plantingDate?: string;
}

/**
 * Supplied by the app shell so feature pages can show the growth visualizer
 * without importing the crops or field-records features directly.
 */
export type RenderGrowthPreview = (subject: GrowthPreviewSubject, onClose: () => void) => ReactNode;
