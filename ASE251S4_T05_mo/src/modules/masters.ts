import {
  CROP_TYPES,
  IRRIGATION_STATUSES,
  IRRIGATION_SYSTEM_TYPES,
  MEASUREMENT_UNITS,
  SOIL_TYPES,
  SUPPLY_TYPES,
  USER_ROLES,
} from '../constants';
import type {
  CropWriteDto,
  MasterModuleConfig,
  MasterModuleKey,
  PlotWriteDto,
  SupplyWriteDto,
  UserWriteDto,
} from '../types';
import {
  formatCurrency,
  formatYesNo,
  parseBoolean,
  parseDecimal,
  parseInteger,
  parseOptionalDecimal,
  readOptionalTrimmed,
  readTrimmed,
  requireKind,
  toDisplayString,
} from '../utils';

const suppliesModule: MasterModuleConfig = {
  key: 'supplies',
  title: 'Insumos',
  singular: 'insumo',
  icon: { name: 'flask-outline', family: 'ionicons' },
  endpoint: '/insumos',
  deleteNote:
    'Solo se puede eliminar un insumo con stock 0. Edítelo y deje el stock en 0 antes de eliminarlo.',
  fields: [
    { key: 'name', label: 'Nombre', type: 'text', required: true, maxLength: 100, placeholder: 'Ej. Urea' },
    { key: 'description', label: 'Descripción', type: 'multiline', maxLength: 1000 },
    { key: 'price', label: 'Precio (S/)', type: 'decimal', required: true, min: 0.01, max: 50000, placeholder: '0.00' },
    { key: 'stock', label: 'Stock', type: 'integer', required: true, min: 0, placeholder: '0' },
    { key: 'supplyType', label: 'Tipo de insumo', type: 'options', required: true, options: SUPPLY_TYPES },
    { key: 'unitOfMeasure', label: 'Unidad de medida', type: 'options', required: true, options: MEASUREMENT_UNITS },
    { key: 'supplier', label: 'Proveedor', type: 'text', maxLength: 100, placeholder: 'Ej. Fertisur' },
    { key: 'presentation', label: 'Presentación', type: 'text', maxLength: 100, placeholder: 'Ej. Saco 50kg' },
  ],
  toFormValues: (record) => {
    const supply = requireKind(record, 'supplies');
    return {
      name: supply.name,
      description: supply.description ?? '',
      price: String(supply.price),
      stock: String(supply.stock),
      supplyType: supply.supplyType,
      unitOfMeasure: supply.unitOfMeasure,
      supplier: supply.supplier ?? '',
      presentation: supply.presentation ?? '',
    };
  },
  toWritePayload: (values): SupplyWriteDto => ({
    name: readTrimmed(values, 'name'),
    description: readOptionalTrimmed(values, 'description'),
    price: parseDecimal(values, 'price'),
    stock: parseInteger(values, 'stock'),
    supplyType: readTrimmed(values, 'supplyType'),
    unitOfMeasure: readTrimmed(values, 'unitOfMeasure'),
    supplier: readOptionalTrimmed(values, 'supplier'),
    presentation: readOptionalTrimmed(values, 'presentation'),
  }),
  buildSummary: (record) => {
    const supply = requireKind(record, 'supplies');
    return {
      title: supply.name,
      subtitle: supply.supplier ? `Proveedor: ${supply.supplier}` : undefined,
      badge: supply.supplyType || undefined,
      value: formatCurrency(supply.price),
      detail: `Stock: ${supply.stock} ${supply.unitOfMeasure}`.trim(),
    };
  },
  buildRows: (record) => {
    const supply = requireKind(record, 'supplies');
    return [
      ['Descripción', supply.description],
      ['Tipo', supply.supplyType],
      ['Precio', formatCurrency(supply.price)],
      ['Stock', `${supply.stock} ${supply.unitOfMeasure}`.trim()],
      ['Proveedor', supply.supplier],
      ['Presentación', supply.presentation],
    ];
  },
};

const plotsModule: MasterModuleConfig = {
  key: 'plots',
  title: 'Parcelas',
  singular: 'parcela',
  icon: { name: 'map-outline', family: 'ionicons' },
  endpoint: '/parcelas',
  fields: [
    { key: 'name', label: 'Nombre', type: 'text', required: true, maxLength: 100, placeholder: 'Ej. Parcela Norte 1' },
    { key: 'location', label: 'Ubicación', type: 'text', maxLength: 200, placeholder: 'Ej. Sector A - Lote 1' },
    { key: 'areaHectares', label: 'Área (hectáreas)', type: 'decimal', required: true, min: 0.01, placeholder: '0.0' },
    { key: 'soilType', label: 'Tipo de suelo', type: 'options', required: true, options: SOIL_TYPES },
    { key: 'irrigationStatus', label: 'Estado de riego', type: 'options', required: true, options: IRRIGATION_STATUSES },
    { key: 'manager', label: 'Responsable', type: 'text', maxLength: 100 },
    { key: 'currentCrop', label: 'Cultivo actual', type: 'text', maxLength: 100, placeholder: 'Ej. Palta Hass' },
    { key: 'lastPlantingDate', label: 'Fecha última siembra', type: 'date', placeholder: 'AAAA-MM-DD' },
    { key: 'estimatedYield', label: 'Producción estimada', type: 'text', maxLength: 100, placeholder: 'Ej. 50 toneladas' },
    { key: 'notes', label: 'Observaciones', type: 'multiline' },
    { key: 'soilAveragePh', label: 'Suelo: pH promedio', type: 'decimal', min: 0, max: 14, placeholder: '7.0' },
    { key: 'soilOrganicMatterPct', label: 'Suelo: materia orgánica (%)', type: 'decimal', min: 0, max: 100, placeholder: '2.5' },
    { key: 'irrigationSystemType', label: 'Riego: tipo de sistema', type: 'options', options: IRRIGATION_SYSTEM_TYPES },
    { key: 'irrigationFlowRateLph', label: 'Riego: caudal (L/h)', type: 'decimal', min: 0, placeholder: '1.6' },
    { key: 'irrigationValveSector', label: 'Riego: sector / válvula', type: 'text', maxLength: 20, placeholder: 'V-01' },
    { key: 'inUse', label: 'Parcela en uso', type: 'boolean' },
  ],
  toFormValues: (record) => {
    const plot = requireKind(record, 'plots');
    return {
      name: plot.name,
      location: plot.location ?? '',
      areaHectares: String(plot.areaHectares),
      soilType: plot.soilType,
      irrigationStatus: plot.irrigationStatus,
      manager: plot.manager ?? '',
      currentCrop: plot.currentCrop ?? '',
      lastPlantingDate: plot.lastPlantingDate ?? '',
      estimatedYield: plot.estimatedYield ?? '',
      notes: plot.notes ?? '',
      soilAveragePh: toDisplayString(plot.soilConditions?.averagePh),
      soilOrganicMatterPct: toDisplayString(plot.soilConditions?.organicMatterPct),
      irrigationSystemType: plot.irrigationSystem?.systemType ?? '',
      irrigationFlowRateLph: toDisplayString(plot.irrigationSystem?.flowRateLph),
      irrigationValveSector: plot.irrigationSystem?.valveSector ?? '',
      inUse: String(plot.inUse),
    };
  },
  toWritePayload: (values): PlotWriteDto => {
    const averagePh = parseOptionalDecimal(values, 'soilAveragePh');
    const organicMatterPct = parseOptionalDecimal(values, 'soilOrganicMatterPct');
    const systemType = readOptionalTrimmed(values, 'irrigationSystemType');
    const flowRateLph = parseOptionalDecimal(values, 'irrigationFlowRateLph');
    const valveSector = readOptionalTrimmed(values, 'irrigationValveSector');

    return {
      name: readTrimmed(values, 'name'),
      location: readOptionalTrimmed(values, 'location'),
      areaHectares: parseDecimal(values, 'areaHectares'),
      soilType: readTrimmed(values, 'soilType'),
      irrigationStatus: readTrimmed(values, 'irrigationStatus'),
      manager: readOptionalTrimmed(values, 'manager'),
      currentCrop: readOptionalTrimmed(values, 'currentCrop'),
      lastPlantingDate: readOptionalTrimmed(values, 'lastPlantingDate'),
      estimatedYield: readOptionalTrimmed(values, 'estimatedYield'),
      notes: readOptionalTrimmed(values, 'notes'),
      soilConditions:
        averagePh !== undefined || organicMatterPct !== undefined
          ? { averagePh, organicMatterPct }
          : undefined,
      irrigationSystem:
        systemType || flowRateLph !== undefined || valveSector
          ? { systemType, flowRateLph, valveSector }
          : undefined,
      inUse: parseBoolean(values, 'inUse'),
    };
  },
  buildSummary: (record) => {
    const plot = requireKind(record, 'plots');
    return {
      title: plot.name,
      subtitle: plot.location,
      badge: plot.soilType || undefined,
      value: `${plot.areaHectares} ha`,
      detail: `Riego: ${plot.irrigationStatus || '—'} · ${plot.inUse ? 'En uso' : 'Libre'}`,
    };
  },
  buildRows: (record) => {
    const plot = requireKind(record, 'plots');
    const soil = plot.soilConditions;
    const irrigation = plot.irrigationSystem;
    return [
      ['Ubicación', plot.location],
      ['Área', `${plot.areaHectares} ha`],
      ['Tipo de suelo', plot.soilType],
      ['Estado de riego', plot.irrigationStatus],
      ['Responsable', plot.manager],
      ['Cultivo actual', plot.currentCrop],
      ['Última siembra', plot.lastPlantingDate],
      ['Producción estimada', plot.estimatedYield],
      ['En uso', formatYesNo(plot.inUse)],
      ['Observaciones', plot.notes],
      [
        'Suelo (embebido)',
        soil
          ? `${toDisplayString(soil.texture)} · pH ${toDisplayString(soil.averagePh)} · MO ${toDisplayString(soil.organicMatterPct)}%`
          : null,
      ],
      [
        'Riego (embebido)',
        irrigation
          ? `${toDisplayString(irrigation.systemType)} · ${toDisplayString(irrigation.flowRateLph)} L/h · ${toDisplayString(irrigation.valveSector)}`
          : null,
      ],
    ];
  },
};

const usersModule: MasterModuleConfig = {
  key: 'users',
  title: 'Usuarios',
  singular: 'usuario',
  icon: { name: 'people-outline', family: 'ionicons' },
  endpoint: '/usuarios',
  fields: [
    { key: 'firstName', label: 'Nombre', type: 'text', required: true, maxLength: 100 },
    { key: 'lastName', label: 'Apellido', type: 'text', required: true, maxLength: 100 },
    { key: 'email', label: 'Correo', type: 'email', required: true, maxLength: 100, placeholder: 'usuario@agro.com' },
    { key: 'password', label: 'Contraseña', type: 'password', requiredOnCreate: true, placeholder: 'En edición, vacío = no cambiar' },
    { key: 'role', label: 'Rol', type: 'options', required: true, options: USER_ROLES },
    { key: 'birthDate', label: 'Fecha de nacimiento', type: 'date', placeholder: 'AAAA-MM-DD' },
    { key: 'hireDate', label: 'Fecha de contratación', type: 'date', placeholder: 'AAAA-MM-DD' },
  ],
  toFormValues: (record) => {
    const user = requireKind(record, 'users');
    return {
      firstName: user.firstName,
      lastName: user.lastName,
      email: user.email,
      password: '',
      role: user.role,
      birthDate: user.birthDate ?? '',
      hireDate: user.hireDate ?? '',
    };
  },
  toWritePayload: (values): UserWriteDto => ({
    firstName: readTrimmed(values, 'firstName'),
    lastName: readTrimmed(values, 'lastName'),
    email: readTrimmed(values, 'email'),
    password: readOptionalTrimmed(values, 'password'),
    role: readTrimmed(values, 'role'),
    birthDate: readOptionalTrimmed(values, 'birthDate'),
    hireDate: readOptionalTrimmed(values, 'hireDate'),
  }),
  buildSummary: (record) => {
    const user = requireKind(record, 'users');
    return {
      title: `${user.firstName} ${user.lastName}`.trim(),
      subtitle: user.email || undefined,
      badge: user.role || undefined,
      detail: user.hireDate ? `Contratado: ${user.hireDate}` : undefined,
    };
  },
  buildRows: (record) => {
    const user = requireKind(record, 'users');
    return [
      ['Correo', user.email],
      ['Rol', user.role],
      ['Fecha de nacimiento', user.birthDate],
      ['Fecha de contratación', user.hireDate],
    ];
  },
};

const cropsModule: MasterModuleConfig = {
  key: 'crops',
  title: 'Cultivos',
  singular: 'cultivo',
  icon: { name: 'leaf-outline', family: 'ionicons' },
  endpoint: '/cultivos',
  deleteNote:
    'Al desactivar un cultivo, su parcela asignada quedará automáticamente LIBRE (Disponible) para recibir un nuevo cultivo.',
  fields: [
    {
      key: 'plotId',
      label: 'Parcela asignada (Regla 1:1)',
      type: 'select',
      required: true,
      source: 'plots',
    },
    {
      key: 'name',
      label: 'Nombre del cultivo',
      type: 'text',
      required: true,
      maxLength: 100,
      placeholder: 'Ej. Palta Hass Exportación',
    },
    {
      key: 'cropType',
      label: 'Tipo de cultivo',
      type: 'options',
      required: true,
      options: CROP_TYPES,
    },
    {
      key: 'irrigationFrequencyDays',
      label: 'Frecuencia de riego (días)',
      type: 'integer',
      required: true,
      min: 1,
      max: 90,
      placeholder: '3',
    },
    {
      key: 'idealTemperature',
      label: 'Temperatura ideal (°C)',
      type: 'decimal',
      required: true,
      min: -5,
      max: 55,
      placeholder: '22.0',
    },
    {
      key: 'plantingDate',
      label: 'Fecha de siembra',
      type: 'date',
      placeholder: 'AAAA-MM-DD',
    },
    {
      key: 'requiresShade',
      label: 'Requiere malla sombra',
      type: 'boolean',
    },
    {
      key: 'notes',
      label: 'Observaciones técnicas',
      type: 'multiline',
    },
  ],
  toFormValues: (record) => {
    const crop = requireKind(record, 'crops');
    return {
      plotId: crop.plotId,
      name: crop.name,
      cropType: crop.cropType,
      irrigationFrequencyDays: String(crop.irrigationFrequencyDays),
      idealTemperature: String(crop.idealTemperature),
      plantingDate: crop.plantingDate ?? '',
      requiresShade: String(crop.requiresShade),
      notes: crop.notes ?? '',
    };
  },
  toWritePayload: (values): CropWriteDto => ({
    plotId: readTrimmed(values, 'plotId'),
    name: readTrimmed(values, 'name'),
    cropType: readTrimmed(values, 'cropType'),
    irrigationFrequencyDays: parseInteger(values, 'irrigationFrequencyDays'),
    idealTemperature: parseDecimal(values, 'idealTemperature'),
    plantingDate: readOptionalTrimmed(values, 'plantingDate'),
    requiresShade: parseBoolean(values, 'requiresShade'),
    notes: readOptionalTrimmed(values, 'notes'),
  }),
  buildSummary: (record) => {
    const crop = requireKind(record, 'crops');
    const plotDisplay = crop.plotName ? `${crop.plotName} (${crop.plotId})` : crop.plotId;
    return {
      title: crop.name,
      subtitle: `Parcela: ${plotDisplay}`,
      badge: crop.cropType || undefined,
      value: `${crop.idealTemperature} °C`,
      detail: `Riego cada ${crop.irrigationFrequencyDays} días · ${crop.plantingDate ? `Siembra ${crop.plantingDate}` : 'Ciclo activo'}`,
    };
  },
  buildRows: (record) => {
    const crop = requireKind(record, 'crops');
    return [
      ['Parcela asignada', crop.plotName ? `${crop.plotName} (${crop.plotId})` : crop.plotId],
      [
        'Estado de parcela',
        crop.plotInUse !== undefined ? (crop.plotInUse ? 'En uso (Asignada a este cultivo)' : 'Disponible') : 'Vinculada',
      ],
      ['Área de parcela', crop.plotAreaHectares !== undefined ? `${crop.plotAreaHectares} ha` : null],
      ['Tipo de suelo', crop.plotSoilType],
      ['Tipo de cultivo', crop.cropType],
      ['Frecuencia de riego', `Cada ${crop.irrigationFrequencyDays} días`],
      ['Temperatura ideal', `${crop.idealTemperature} °C`],
      ['Fecha de siembra', crop.plantingDate],
      ['Requiere sombra', formatYesNo(crop.requiresShade)],
      ['Observaciones', crop.notes],
    ];
  },
};

export const MASTER_MODULES: Record<MasterModuleKey, MasterModuleConfig> = {
  supplies: suppliesModule,
  plots: plotsModule,
  crops: cropsModule,
  users: usersModule,
};

const isMasterModuleKey = (moduleKey: string): moduleKey is MasterModuleKey => moduleKey in MASTER_MODULES;

export function getMasterModule(moduleKey: string | null): MasterModuleConfig | null {
  if (!moduleKey) return null;
  if (isMasterModuleKey(moduleKey)) {
    return MASTER_MODULES[moduleKey];
  }
  return null;
}
