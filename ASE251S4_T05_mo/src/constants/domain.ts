export const SUPPLY_TYPES = [
  'FERTILIZANTE',
  'PESTICIDA',
  'HERBICIDA',
  'FUNGICIDA',
  'SEMILLA',
  'OTRO',
] as const;

export const MEASUREMENT_UNITS = [
  'kg',
  'g',
  'L',
  'ml',
  'unidad',
  'bolsa',
  'saco',
  'bidon',
  'tonelada',
] as const;

export const SOIL_TYPES = [
  'Arcilloso',
  'Arenoso',
  'Franco',
  'Limoso',
  'Franco Arenoso',
  'Franco Limoso',
  'Arcillo Limoso',
] as const;

export const IRRIGATION_STATUSES = ['Completo', 'En Proceso', 'Pendiente'] as const;

export const IRRIGATION_SYSTEM_TYPES = ['Goteo', 'Aspersión', 'Gravedad', 'Microaspersión'] as const;

export const USER_ROLES = [
  'ADMIN',
  'SUPERVISOR',
  'SUPERVISOR_ALMACEN',
  'OPERADOR',
  'OPERARIO',
  'TECNICO',
  'AGRONOMO',
] as const;

export const ACTIVITY_TYPES = [
  'Fumigación',
  'Riego',
  'Fertilización',
  'Poda',
  'Control Fitosanitario',
  'Deshierbo',
] as const;

export const PHENOLOGICAL_STAGES = [
  'GERMINACION',
  'CRECIMIENTO',
  'FLORACION',
  'FRUCTIFICACION',
  'COSECHA',
  'POST-COSECHA',
] as const;

export const CROP_TYPES = [
  'Frutal Perenne',
  'Arbusto Frutal',
  'Hortaliza',
  'Frutal Caducifolio',
  'Cítrico',
  'Frutal',
  'Vid',
  'Berry',
] as const;

export const CROP_CONDITIONS = ['OPTIMO', 'REGULAR', 'CRITICO'] as const;

export const WEATHER_CONDITIONS = ['SOLEADO', 'NUBLADO', 'LLUVIOSO', 'VENTOSO'] as const;
