export interface PhenologicalStageInfo {
  num: number;
  range: string;
  name: string;
  shortName: string;
  days: string;
  description: string;
  recommendedTasks: string;
  nutrients: string;
  managementAlert: string;
}

export const TOTAL_PHENOLOGICAL_STAGES = 4;
export const MIN_STAGE_PROGRESS = 1;
export const MAX_STAGE_PROGRESS = 100;

/** Upper progress bound (inclusive) of stages 1 to 3; anything above belongs to stage 4. */
export const STAGE_PROGRESS_UPPER_BOUNDS = [15, 40, 75] as const;

/** Progress shown when the user jumps to a stage from the stage tabs. */
export const STAGE_PROGRESS_PRESETS: Record<number, number> = { 1: 10, 2: 30, 3: 60, 4: 90 };

export const PHENOLOGICAL_STAGES: readonly PhenologicalStageInfo[] = [
  {
    num: 1,
    range: '0% - 15%',
    name: 'Siembra y Emergencia Radicular',
    shortName: 'Germinación',
    days: 'Día 1 a 15',
    description:
      'La semilla o plántula se establece en el estrato subterráneo. La radícula primaria explora el perfil de suelo fijando el anclaje inicial del cultivo.',
    recommendedTasks:
      'Riego de asiento para mantener bulbo húmedo, deshierbe manual en camellón y aplicación de bioestimulantes de enraizamiento.',
    nutrients: 'Fósforo (P) soluble para desarrollo del sistema radicular y micorrizas.',
    managementAlert:
      'Evitar encharcamientos prolongados para prevenir asfixia radicular y hongos de suelo (Phytophthora).',
  },
  {
    num: 2,
    range: '16% - 40%',
    name: 'Desarrollo Vegetativo y Macollamiento',
    shortName: 'Crecimiento',
    days: 'Día 16 a 45',
    description:
      'Brotación vigorosa de ramas laterales y emisión de hojas verdaderas. Inicio de alta fotosíntesis y consolidación de masa foliar.',
    recommendedTasks:
      'Aporque de camellones, entutorado (si aplica), desbrote lateral y monitoreo de plagas masticadoras.',
    nutrients: 'Nitrógeno (N) balanceado, Magnesio (Mg) y Hierro (Fe) para síntesis de clorofila.',
    managementAlert:
      'Cuidar el estrés por calor; el tejido foliar tierno requiere humedad constante y suelo bien oxigenado.',
  },
  {
    num: 3,
    range: '41% - 75%',
    name: 'Floración y Cuajado de Fruto',
    shortName: 'Floración',
    days: 'Día 46 a 110',
    description:
      'Aparición de botones florales, polinización activa y retención de primordios frutales. Período crítico de demanda hídrica.',
    recommendedTasks:
      'Instalación de colmenas polinizadoras, poda de ventilación y aspersión preventiva contra botrytis.',
    nutrients: 'Calcio (Ca), Boro (B) y Zinc (Zn) para viabilidad polínica y amarre del fruto.',
    managementAlert:
      'No provocar estrés hídrico; cambios bruscos de humedad causan aborto masivo de flor.',
  },
  {
    num: 4,
    range: '76% - 100%',
    name: 'Maduración Productiva y Cosecha Comercial',
    shortName: 'Maduración y Cosecha',
    days: 'Día 111+',
    description:
      'Llenado y maduración final del fruto. Acumulación óptima de azúcares, materia seca y calibre exportable listo para corte.',
    recommendedTasks:
      'Muestreo de grados Brix y materia seca en campo, desinfección de tijeras de corte y logística de jabas.',
    nutrients: 'Sulfato de Potasio (K) para coloración, firmeza de cáscara y peso final.',
    managementAlert:
      'Respetar los periodos de carencia fitosanitaria antes del ingreso de cuadrillas de cosecha.',
  },
];
