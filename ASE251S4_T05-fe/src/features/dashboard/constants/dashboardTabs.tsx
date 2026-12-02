import React from 'react';
import { BarChart3, Package, Sprout, Users } from 'lucide-react';
import type { DashboardSection } from '../hooks/useDashboard';

export interface DashboardTabConfig {
  section: DashboardSection;
  label: string;
  icon: React.ReactNode;
}

export const DASHBOARD_TABS: readonly DashboardTabConfig[] = [
  { section: 'general', label: 'Resumen Ejecutivo y Costos', icon: <BarChart3 size={16} /> },
  { section: 'fieldOperations', label: 'Labores Agrícolas y Consumo de Insumos', icon: <Package size={16} /> },
  { section: 'harvests', label: 'Control de Cosechas y Rendimiento', icon: <Sprout size={16} /> },
  { section: 'workforce', label: 'Mano de Obra y Asignación de Jornales', icon: <Users size={16} /> },
];
