import type {
  ActivityCatalogDto,
  ActivityDetailDto,
  ActivityDto,
  ActivityWriteDto,
  AssignmentDetailDto,
  AssignmentDto,
  AssignmentWriteDto,
  AuditMetadata,
  CropCatalogDto,
  CropDto,
  CropWriteDto,
  FieldRecordDto,
  FieldRecordWriteDto,
  HarvestDetailDto,
  HarvestDto,
  HarvestWriteDto,
  ImportSummaryDto,
  IrrigationSystemDto,
  LoginRequest,
  MasterEntityDto,
  MasterModuleKey,
  MasterWriteDto,
  OperatorTaskDto,
  OperatorTaskSupplyDto,
  PlotCatalogDto,
  PlotDto,
  PlotWriteDto,
  SoilConditionsDto,
  SupplyCatalogDto,
  SupplyDto,
  SupplyWriteDto,
  TransactionEntityDto,
  TransactionModuleKey,
  TransactionWriteDto,
  UserCatalogDto,
  UserDto,
  UserSession,
  UserWriteDto,
} from '../types';

// Each write DTO has a field no other DTO of its group has, so the payload type can be checked safely.
const isSupplyWrite = (payload: MasterWriteDto): payload is SupplyWriteDto => 'stock' in payload;
const isPlotWrite = (payload: MasterWriteDto): payload is PlotWriteDto => 'areaHectares' in payload;
const isCropWrite = (payload: MasterWriteDto): payload is CropWriteDto => 'plotId' in payload;
const isUserWrite = (payload: MasterWriteDto): payload is UserWriteDto => 'email' in payload;
const isHarvestWrite = (payload: TransactionWriteDto): payload is HarvestWriteDto =>
  'harvestDate' in payload;
const isActivityWrite = (payload: TransactionWriteDto): payload is ActivityWriteDto =>
  'activityType' in payload;
const isAssignmentWrite = (payload: TransactionWriteDto): payload is AssignmentWriteDto =>
  'hoursWorked' in payload;

function requirePayload<P, T extends P>(
  payload: P,
  isExpected: (value: P) => value is T,
  moduleKey: string,
): T {
  if (!isExpected(payload)) {
    throw new Error(`El formulario enviado no corresponde al módulo ${moduleKey}.`);
  }
  return payload;
}

type WireObject = Record<string, unknown>;

/**
 * External REST API JSON contract key dictionary.
 * All internal TypeScript models, services, modules, and screens use English identifiers;
 * external backend payload keys are isolated exclusively in this mapper boundary.
 */
const WIRE = {
  id: 'id',
  active: 'estado',
  createdAt: 'createdAt',
  updatedAt: 'updatedAt',
  deletedAt: 'deletedAt',
  restoredAt: 'restoredAt',
  name: 'nombre',
  firstName: 'nombre',
  lastName: 'apellido',
  email: 'correo',
  password: 'password',
  role: 'rol',
  token: 'token',
  description: 'descripcion',
  price: 'precio',
  stock: 'stock',
  supplyType: 'tipoInsumo',
  unitOfMeasure: 'unidadMedida',
  supplier: 'proveedor',
  presentation: 'presentacion',
  location: 'ubicacion',
  areaHectares: 'areaHectareas',
  soilType: 'tipoSuelo',
  irrigationStatus: 'estadoRiego',
  manager: 'responsable',
  currentCrop: 'cultivoActual',
  lastPlantingDate: 'fechaUltimaSiembra',
  estimatedYield: 'produccionEstimada',
  notes: 'observaciones',
  singleNote: 'observacion',
  soilConditions: 'condicionesEdaficas',
  texture: 'textura',
  averagePh: 'phPromedio',
  organicMatterPct: 'materiaOrganicaPct',
  irrigationSystem: 'sistemaRiego',
  systemType: 'tipo',
  flowRateLph: 'caudalLph',
  valveSector: 'sectorValvula',
  inUse: 'enUso',
  birthDate: 'fechaNacimiento',
  hireDate: 'fechaContratacion',
  harvestId: 'idHarvest',
  harvestDate: 'fechaCosecha',
  details: 'detalles',
  cropId: 'idCultivo',
  plotId: 'idParcela',
  plot: 'parcela',
  cropName: 'nombreCultivo',
  cropType: 'tipoCultivo',
  irrigationFrequencyDays: 'frecuenciaRiegoDias',
  idealTemperature: 'temperaturaIdeal',
  plantingDate: 'fechaSiembra',
  requiresShade: 'requiereSombra',
  optimalKilos: 'kilosOptimos',
  lossKilos: 'kilosMerma',
  totalKilos: 'totalKilos',
  activityId: 'idActividad',
  activityType: 'tipoActividad',
  activityDate: 'fechaActividad',
  completed: 'completado',
  totalCost: 'costoTotal',
  supplyId: 'idInsumo',
  supplyName: 'nombreInsumo',
  quantity: 'cantidad',
  unitPrice: 'precioUnitario',
  subtotal: 'subtotal',
  assignmentId: 'idAsignacionCabecera',
  assignmentDate: 'fechaAsignacion',
  hoursWorked: 'horasTrabajadas',
  totalLaborCost: 'costoTotalManoObra',
  userId: 'idUsuario',
  workerFullName: 'nombreCompletoUsuario',
  evaluatorName: 'nombreUsuario',
  laborCost: 'costoManoObra',
  recordId: 'idFicha',
  recordCode: 'codigoFicha',
  recordDate: 'fechaRegistro',
  phenologicalStage: 'etapaFenologica',
  cropStatus: 'estadoCultivo',
  weatherCondition: 'condicionClima',
  ambientTemperature: 'temperaturaAmb',
  relativeHumidity: 'humedadRelativa',
  needsIrrigation: 'necesitaRiego',
  needsFumigation: 'necesitaFumigacion',
  diagnosis: 'diagnostico',
  actionTaken: 'accionTomada',
  pendingAction: 'accionPendiente',
  totalRows: 'totalFilas',
  importedCount: 'importados',
  failedCount: 'fallidos',
  errors: 'errores',
} as const;

function assertObject(raw: unknown, context: string): WireObject {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) {
    throw new Error(`Invalid server response for ${context}: expected JSON object.`);
  }
  return raw as WireObject;
}

function assertArray(raw: unknown, context: string): unknown[] {
  if (!Array.isArray(raw)) {
    throw new Error(`Invalid server response for ${context}: expected JSON array.`);
  }
  return raw;
}

function readOptionalObject(source: WireObject, key: string): WireObject | null {
  const value = source[key];
  if (value && typeof value === 'object' && !Array.isArray(value)) {
    return value as WireObject;
  }
  return null;
}

function readOptionalString(source: WireObject, key: string): string | undefined {
  const value = source[key];
  if (value === undefined || value === null || value === '') return undefined;
  return String(value);
}

function readString(source: WireObject, key: string, fallback = ''): string {
  return readOptionalString(source, key) ?? fallback;
}

function readOptionalNumber(source: WireObject, key: string): number | undefined {
  const value = source[key];
  if (value === undefined || value === null || value === '') return undefined;
  const parsed = Number(value);
  return Number.isFinite(parsed) ? parsed : undefined;
}

function readNumber(source: WireObject, key: string, fallback = 0): number {
  return readOptionalNumber(source, key) ?? fallback;
}

function readBoolean(source: WireObject, key: string, fallback = false): boolean {
  const value = source[key];
  if (typeof value === 'boolean') return value;
  if (value === 'true') return true;
  if (value === 'false') return false;
  return fallback;
}

function readStringArray(source: WireObject, key: string): string[] {
  const value = source[key];
  if (!Array.isArray(value)) return [];
  return value.map((item) => String(item));
}

function buildDeterministicId(prefix: string, parts: (string | number | undefined)[]): string {
  const fingerprint = parts
    .filter((part) => part !== undefined && part !== '')
    .join('|');
  return `${prefix}:${fingerprint || 'record'}`;
}

function decodeAudit(obj: WireObject): AuditMetadata {
  return {
    active: readBoolean(obj, WIRE.active, true),
    createdAt: readOptionalString(obj, WIRE.createdAt),
    updatedAt: readOptionalString(obj, WIRE.updatedAt),
    deletedAt: readOptionalString(obj, WIRE.deletedAt),
    restoredAt: readOptionalString(obj, WIRE.restoredAt),
  };
}

export class WireMapperService {
  static encodeLoginRequest(request: LoginRequest): WireObject {
    return {
      [WIRE.email]: request.email.trim(),
      [WIRE.password]: request.password,
    };
  }

  static decodeUserSession(raw: unknown): UserSession {
    const obj = assertObject(raw, 'UserSession');
    const id = readString(obj, WIRE.id);
    const email = readString(obj, WIRE.email);
    const role = readString(obj, WIRE.role);
    const token = readString(obj, WIRE.token);

    if (!id || !email || !role || !token) {
      throw new Error('Invalid server response for UserSession: missing required fields.');
    }

    return {
      id,
      firstName: readString(obj, WIRE.firstName),
      lastName: readString(obj, WIRE.lastName),
      email,
      role,
      token,
    };
  }

  static decodeImportSummary(raw: unknown): ImportSummaryDto {
    const obj = assertObject(raw, 'ImportSummary');
    return {
      totalRows: readNumber(obj, WIRE.totalRows),
      importedCount: readNumber(obj, WIRE.importedCount),
      failedCount: readNumber(obj, WIRE.failedCount),
      errors: readStringArray(obj, WIRE.errors),
    };
  }

  static decodeSupply(raw: unknown): SupplyDto {
    const obj = assertObject(raw, 'Supply');
    const name = readString(obj, WIRE.name);
    const supplyType = readString(obj, WIRE.supplyType);
    const id =
      readOptionalString(obj, WIRE.id) ??
      buildDeterministicId('supply', [name, supplyType, readOptionalString(obj, WIRE.supplier)]);

    return {
      kind: 'supplies',
      ...decodeAudit(obj),
      id,
      name,
      description: readOptionalString(obj, WIRE.description),
      price: readNumber(obj, WIRE.price),
      stock: readNumber(obj, WIRE.stock),
      supplyType,
      unitOfMeasure: readString(obj, WIRE.unitOfMeasure),
      supplier: readOptionalString(obj, WIRE.supplier),
      presentation: readOptionalString(obj, WIRE.presentation),
    };
  }

  static decodePlot(raw: unknown): PlotDto {
    const obj = assertObject(raw, 'Plot');
    const name = readString(obj, WIRE.name);
    const location = readOptionalString(obj, WIRE.location);
    const id =
      readOptionalString(obj, WIRE.id) ??
      buildDeterministicId('plot', [name, location, readOptionalString(obj, WIRE.soilType)]);

    const rawSoil = readOptionalObject(obj, WIRE.soilConditions);
    const soilConditions: SoilConditionsDto | undefined = rawSoil
      ? {
          texture: readOptionalString(rawSoil, WIRE.texture),
          averagePh: readOptionalNumber(rawSoil, WIRE.averagePh),
          organicMatterPct: readOptionalNumber(rawSoil, WIRE.organicMatterPct),
        }
      : undefined;

    const rawIrrigation = readOptionalObject(obj, WIRE.irrigationSystem);
    const irrigationSystem: IrrigationSystemDto | undefined = rawIrrigation
      ? {
          systemType: readOptionalString(rawIrrigation, WIRE.systemType),
          flowRateLph: readOptionalNumber(rawIrrigation, WIRE.flowRateLph),
          valveSector: readOptionalString(rawIrrigation, WIRE.valveSector),
        }
      : undefined;

    return {
      kind: 'plots',
      ...decodeAudit(obj),
      id,
      name,
      location,
      areaHectares: readNumber(obj, WIRE.areaHectares),
      soilType: readString(obj, WIRE.soilType),
      irrigationStatus: readString(obj, WIRE.irrigationStatus),
      manager: readOptionalString(obj, WIRE.manager),
      currentCrop: readOptionalString(obj, WIRE.currentCrop),
      lastPlantingDate: readOptionalString(obj, WIRE.lastPlantingDate),
      estimatedYield: readOptionalString(obj, WIRE.estimatedYield),
      notes: readOptionalString(obj, WIRE.notes),
      soilConditions,
      irrigationSystem,
      inUse: readBoolean(obj, WIRE.inUse),
    };
  }

  static decodeUser(raw: unknown): UserDto {
    const obj = assertObject(raw, 'User');
    const email = readString(obj, WIRE.email);
    const id =
      readOptionalString(obj, WIRE.id) ??
      buildDeterministicId('user', [email, readString(obj, WIRE.firstName)]);

    return {
      kind: 'users',
      ...decodeAudit(obj),
      id,
      firstName: readString(obj, WIRE.firstName),
      lastName: readString(obj, WIRE.lastName),
      email,
      role: readString(obj, WIRE.role),
      birthDate: readOptionalString(obj, WIRE.birthDate),
      hireDate: readOptionalString(obj, WIRE.hireDate),
    };
  }

  static decodeCrop(raw: unknown): CropDto {
    const obj = assertObject(raw, 'Crop');
    const numericId = readOptionalNumber(obj, WIRE.cropId);
    const id =
      numericId !== undefined
        ? String(numericId)
        : (readOptionalString(obj, WIRE.id) ??
            buildDeterministicId('crop', [readString(obj, WIRE.name), readString(obj, WIRE.plotId)]));
    const rawPlot = readOptionalObject(obj, WIRE.plot);

    return {
      kind: 'crops',
      ...decodeAudit(obj),
      id,
      plotId: readString(obj, WIRE.plotId),
      plotName: rawPlot ? readOptionalString(rawPlot, WIRE.name) : undefined,
      plotAreaHectares: rawPlot ? readOptionalNumber(rawPlot, WIRE.areaHectares) : undefined,
      plotSoilType: rawPlot ? readOptionalString(rawPlot, WIRE.soilType) : undefined,
      plotInUse: rawPlot ? readBoolean(rawPlot, WIRE.inUse) : undefined,
      name: readString(obj, WIRE.name),
      cropType: readString(obj, WIRE.cropType),
      irrigationFrequencyDays: readNumber(obj, WIRE.irrigationFrequencyDays, 3),
      idealTemperature: readNumber(obj, WIRE.idealTemperature, 22),
      plantingDate: readOptionalString(obj, WIRE.plantingDate),
      requiresShade: readBoolean(obj, WIRE.requiresShade),
      notes: readOptionalString(obj, WIRE.notes),
    };
  }

  static decodeMaster(moduleKey: MasterModuleKey, raw: unknown): MasterEntityDto {
    switch (moduleKey) {
      case 'supplies':
        return WireMapperService.decodeSupply(raw);
      case 'plots':
        return WireMapperService.decodePlot(raw);
      case 'crops':
        return WireMapperService.decodeCrop(raw);
      case 'users':
        return WireMapperService.decodeUser(raw);
    }
  }

  static decodeMasterList(moduleKey: MasterModuleKey, raw: unknown): MasterEntityDto[] {
    return assertArray(raw, `MasterList(${moduleKey})`).map((item) =>
      WireMapperService.decodeMaster(moduleKey, item),
    );
  }

  static encodeMasterPayload(moduleKey: MasterModuleKey, payload: MasterWriteDto): WireObject {
    switch (moduleKey) {
      case 'supplies': {
        const supply = requirePayload(payload, isSupplyWrite, moduleKey);
        const wire: WireObject = {
          [WIRE.name]: supply.name,
          [WIRE.price]: supply.price,
          [WIRE.stock]: supply.stock,
          [WIRE.supplyType]: supply.supplyType,
          [WIRE.unitOfMeasure]: supply.unitOfMeasure,
        };
        if (supply.description) wire[WIRE.description] = supply.description;
        if (supply.supplier) wire[WIRE.supplier] = supply.supplier;
        if (supply.presentation) wire[WIRE.presentation] = supply.presentation;
        return wire;
      }
      case 'plots': {
        const plot = requirePayload(payload, isPlotWrite, moduleKey);
        const wire: WireObject = {
          [WIRE.name]: plot.name,
          [WIRE.areaHectares]: plot.areaHectares,
          [WIRE.soilType]: plot.soilType,
          [WIRE.irrigationStatus]: plot.irrigationStatus,
          [WIRE.inUse]: plot.inUse,
        };
        if (plot.location) wire[WIRE.location] = plot.location;
        if (plot.manager) wire[WIRE.manager] = plot.manager;
        if (plot.currentCrop) wire[WIRE.currentCrop] = plot.currentCrop;
        if (plot.lastPlantingDate) wire[WIRE.lastPlantingDate] = plot.lastPlantingDate;
        if (plot.estimatedYield) wire[WIRE.estimatedYield] = plot.estimatedYield;
        if (plot.notes) wire[WIRE.notes] = plot.notes;
        if (plot.soilConditions) {
          const soilWire: WireObject = {};
          if (plot.soilConditions.averagePh !== undefined) {
            soilWire[WIRE.averagePh] = plot.soilConditions.averagePh;
          }
          if (plot.soilConditions.organicMatterPct !== undefined) {
            soilWire[WIRE.organicMatterPct] = plot.soilConditions.organicMatterPct;
          }
          if (Object.keys(soilWire).length > 0) {
            wire[WIRE.soilConditions] = soilWire;
          }
        }
        if (plot.irrigationSystem) {
          const irrigationWire: WireObject = {};
          if (plot.irrigationSystem.systemType) {
            irrigationWire[WIRE.systemType] = plot.irrigationSystem.systemType;
          }
          if (plot.irrigationSystem.flowRateLph !== undefined) {
            irrigationWire[WIRE.flowRateLph] = plot.irrigationSystem.flowRateLph;
          }
          if (plot.irrigationSystem.valveSector) {
            irrigationWire[WIRE.valveSector] = plot.irrigationSystem.valveSector;
          }
          if (Object.keys(irrigationWire).length > 0) {
            wire[WIRE.irrigationSystem] = irrigationWire;
          }
        }
        return wire;
      }
      case 'crops': {
        const crop = requirePayload(payload, isCropWrite, moduleKey);
        const wire: WireObject = {
          [WIRE.plotId]: crop.plotId,
          [WIRE.name]: crop.name,
          [WIRE.cropType]: crop.cropType,
          [WIRE.irrigationFrequencyDays]: crop.irrigationFrequencyDays,
          [WIRE.idealTemperature]: crop.idealTemperature,
          [WIRE.requiresShade]: crop.requiresShade,
        };
        if (crop.plantingDate) wire[WIRE.plantingDate] = crop.plantingDate;
        if (crop.notes) wire[WIRE.notes] = crop.notes;
        return wire;
      }
      case 'users': {
        const user = requirePayload(payload, isUserWrite, moduleKey);
        const wire: WireObject = {
          [WIRE.firstName]: user.firstName,
          [WIRE.lastName]: user.lastName,
          [WIRE.email]: user.email,
          [WIRE.role]: user.role,
        };
        if (user.password) wire[WIRE.password] = user.password;
        if (user.birthDate) wire[WIRE.birthDate] = user.birthDate;
        if (user.hireDate) wire[WIRE.hireDate] = user.hireDate;
        return wire;
      }
    }
  }

  static decodeHarvest(raw: unknown): HarvestDto {
    const obj = assertObject(raw, 'Harvest');
    const harvestDate = readString(obj, WIRE.harvestDate);
    const manager = readString(obj, WIRE.manager);
    const id =
      readOptionalString(obj, WIRE.harvestId) ??
      readOptionalString(obj, WIRE.id) ??
      buildDeterministicId('harvest', [harvestDate, manager]);

    const rawDetailsField = obj[WIRE.details];
    const rawDetails: unknown[] = Array.isArray(rawDetailsField) ? rawDetailsField : [];
    const details: HarvestDetailDto[] = rawDetails.map((entry, idx) => {
      const detail = assertObject(entry, 'HarvestDetail');
      const cropId = readNumber(detail, WIRE.cropId);
      const optimalKilos = readNumber(detail, WIRE.optimalKilos);
      const lossKilos = readNumber(detail, WIRE.lossKilos);
      const totalKilos = readNumber(detail, WIRE.totalKilos, optimalKilos + lossKilos);
      const detailId =
        readOptionalString(detail, WIRE.id) ??
        buildDeterministicId('harvest-detail', [id, cropId, optimalKilos, lossKilos, idx]);
      return { id: detailId, cropId, optimalKilos, lossKilos, totalKilos };
    });

    return {
      kind: 'harvests',
      ...decodeAudit(obj),
      id,
      manager,
      harvestDate,
      details,
    };
  }

  static decodeActivity(raw: unknown): ActivityDto {
    const obj = assertObject(raw, 'Activity');
    const activityType = readString(obj, WIRE.activityType);
    const cropId = readNumber(obj, WIRE.cropId);
    const id =
      readOptionalString(obj, WIRE.activityId) ??
      readOptionalString(obj, WIRE.id) ??
      buildDeterministicId('activity', [cropId, activityType, readOptionalString(obj, WIRE.activityDate)]);

    const rawDetailsField = obj[WIRE.details];
    const rawDetails: unknown[] = Array.isArray(rawDetailsField) ? rawDetailsField : [];
    const details: ActivityDetailDto[] = rawDetails.map((entry, idx) => {
      const detail = assertObject(entry, 'ActivityDetail');
      const supplyId = readString(detail, WIRE.supplyId);
      const quantity = readNumber(detail, WIRE.quantity);
      const unitPrice = readNumber(detail, WIRE.unitPrice);
      const subtotal = readNumber(detail, WIRE.subtotal, quantity * unitPrice);
      const detailId =
        readOptionalString(detail, WIRE.id) ??
        buildDeterministicId('activity-detail', [id, supplyId, quantity, idx]);
      return {
        id: detailId,
        supplyId,
        supplyName: readOptionalString(detail, WIRE.supplyName),
        quantity,
        unitPrice,
        subtotal,
      };
    });

    return {
      kind: 'activities',
      ...decodeAudit(obj),
      id,
      cropId,
      cropName: readOptionalString(obj, WIRE.cropName),
      activityType,
      description: readOptionalString(obj, WIRE.description),
      activityDate: readOptionalString(obj, WIRE.activityDate),
      completed: readBoolean(obj, WIRE.completed),
      totalCost: readNumber(obj, WIRE.totalCost),
      details,
    };
  }

  static decodeAssignment(raw: unknown): AssignmentDto {
    const obj = assertObject(raw, 'Assignment');
    const activityId = readNumber(obj, WIRE.activityId);
    const id =
      readOptionalString(obj, WIRE.assignmentId) ??
      readOptionalString(obj, WIRE.id) ??
      buildDeterministicId('assignment', [activityId, readOptionalString(obj, WIRE.assignmentDate)]);

    const rawDetailsField = obj[WIRE.details];
    const rawDetails: unknown[] = Array.isArray(rawDetailsField) ? rawDetailsField : [];
    const details: AssignmentDetailDto[] = rawDetails.map((entry, idx) => {
      const detail = assertObject(entry, 'AssignmentDetail');
      const userId = readString(detail, WIRE.userId);
      const laborCost = readNumber(detail, WIRE.laborCost);
      const detailId =
        readOptionalString(detail, WIRE.id) ??
        buildDeterministicId('assignment-detail', [id, userId, laborCost, idx]);
      return {
        id: detailId,
        userId,
        workerFullName: readOptionalString(detail, WIRE.workerFullName),
        laborCost,
      };
    });

    return {
      kind: 'assignments',
      ...decodeAudit(obj),
      id,
      activityId,
      activityType: readOptionalString(obj, WIRE.activityType),
      cropName: readOptionalString(obj, WIRE.cropName),
      assignmentDate: readOptionalString(obj, WIRE.assignmentDate),
      hoursWorked: readNumber(obj, WIRE.hoursWorked),
      totalLaborCost: readNumber(obj, WIRE.totalLaborCost),
      notes: readOptionalString(obj, WIRE.singleNote),
      details,
    };
  }

  static decodeTransaction(moduleKey: TransactionModuleKey, raw: unknown): TransactionEntityDto {
    switch (moduleKey) {
      case 'harvests':
        return WireMapperService.decodeHarvest(raw);
      case 'activities':
        return WireMapperService.decodeActivity(raw);
      case 'assignments':
        return WireMapperService.decodeAssignment(raw);
    }
  }

  static decodeTransactionList(
    moduleKey: TransactionModuleKey,
    raw: unknown,
  ): TransactionEntityDto[] {
    return assertArray(raw, `TransactionList(${moduleKey})`).map((item) =>
      WireMapperService.decodeTransaction(moduleKey, item),
    );
  }

  static encodeTransactionPayload(
    moduleKey: TransactionModuleKey,
    payload: TransactionWriteDto,
  ): WireObject {
    switch (moduleKey) {
      case 'harvests': {
        const harvest = requirePayload(payload, isHarvestWrite, moduleKey);
        return {
          [WIRE.manager]: harvest.manager,
          [WIRE.harvestDate]: harvest.harvestDate,
          [WIRE.details]: harvest.details.map((item) => ({
            [WIRE.cropId]: item.cropId,
            [WIRE.optimalKilos]: item.optimalKilos,
            [WIRE.lossKilos]: item.lossKilos,
          })),
        };
      }
      case 'activities': {
        const activity = requirePayload(payload, isActivityWrite, moduleKey);
        const wire: WireObject = {
          [WIRE.cropId]: activity.cropId,
          [WIRE.activityType]: activity.activityType,
          [WIRE.details]: activity.details.map((item) => ({
            [WIRE.supplyId]: item.supplyId,
            [WIRE.quantity]: item.quantity,
          })),
        };
        if (activity.description) wire[WIRE.description] = activity.description;
        return wire;
      }
      case 'assignments': {
        const assignment = requirePayload(payload, isAssignmentWrite, moduleKey);
        const wire: WireObject = {
          [WIRE.activityId]: assignment.activityId,
          [WIRE.hoursWorked]: assignment.hoursWorked,
          [WIRE.details]: assignment.details.map((item) => ({
            [WIRE.userId]: item.userId,
            [WIRE.laborCost]: item.laborCost,
          })),
        };
        if (assignment.notes) wire[WIRE.singleNote] = assignment.notes;
        return wire;
      }
    }
  }

  static decodeFieldRecord(raw: unknown): FieldRecordDto {
    const obj = assertObject(raw, 'FieldRecord');
    const recordCode = readOptionalString(obj, WIRE.recordCode);
    const recordDate = readOptionalString(obj, WIRE.recordDate);
    const id =
      readOptionalString(obj, WIRE.id) ??
      readOptionalString(obj, WIRE.recordId) ??
      recordCode ??
      buildDeterministicId('field-record', [
        recordDate,
        readOptionalString(obj, WIRE.cropId),
        readOptionalString(obj, WIRE.userId),
      ]);

    return {
      ...decodeAudit(obj),
      id,
      recordCode,
      cropId: readOptionalNumber(obj, WIRE.cropId),
      cropName: readOptionalString(obj, WIRE.cropName),
      userId: readOptionalString(obj, WIRE.userId),
      evaluatorName: readOptionalString(obj, WIRE.evaluatorName),
      recordDate,
      phenologicalStage: readOptionalString(obj, WIRE.phenologicalStage),
      cropStatus: readOptionalString(obj, WIRE.cropStatus),
      weatherCondition: readOptionalString(obj, WIRE.weatherCondition),
      ambientTemperature: readOptionalNumber(obj, WIRE.ambientTemperature),
      relativeHumidity: readOptionalNumber(obj, WIRE.relativeHumidity),
      needsIrrigation: readBoolean(obj, WIRE.needsIrrigation),
      needsFumigation: readBoolean(obj, WIRE.needsFumigation),
      diagnosis: readOptionalString(obj, WIRE.diagnosis),
      actionTaken: readOptionalString(obj, WIRE.actionTaken),
      pendingAction: readOptionalString(obj, WIRE.pendingAction),
    };
  }

  static decodeFieldRecordList(raw: unknown): FieldRecordDto[] {
    return assertArray(raw, 'FieldRecordList').map((item) =>
      WireMapperService.decodeFieldRecord(item),
    );
  }

  static encodeFieldRecordPayload(payload: FieldRecordWriteDto): WireObject {
    const wire: WireObject = {
      [WIRE.cropId]: payload.cropId,
      [WIRE.userId]: payload.userId,
      [WIRE.recordDate]: payload.recordDate,
      [WIRE.phenologicalStage]: payload.phenologicalStage,
      [WIRE.cropStatus]: payload.cropStatus,
      [WIRE.weatherCondition]: payload.weatherCondition,
      [WIRE.needsIrrigation]: payload.needsIrrigation,
      [WIRE.needsFumigation]: payload.needsFumigation,
    };
    if (payload.recordCode) wire[WIRE.recordCode] = payload.recordCode;
    if (payload.ambientTemperature !== undefined) {
      wire[WIRE.ambientTemperature] = payload.ambientTemperature;
    }
    if (payload.relativeHumidity !== undefined) {
      wire[WIRE.relativeHumidity] = payload.relativeHumidity;
    }
    if (payload.diagnosis) wire[WIRE.diagnosis] = payload.diagnosis;
    if (payload.actionTaken) wire[WIRE.actionTaken] = payload.actionTaken;
    if (payload.pendingAction) wire[WIRE.pendingAction] = payload.pendingAction;
    return wire;
  }

  static decodeOperatorTask(raw: unknown): OperatorTaskDto {
    const obj = assertObject(raw, 'OperatorTask');
    const activityId = readNumber(obj, WIRE.activityId);
    const rawDetailsField = obj[WIRE.details];
    const rawDetails: unknown[] = Array.isArray(rawDetailsField) ? rawDetailsField : [];
    const details: OperatorTaskSupplyDto[] = rawDetails.map((entry, idx) => {
      const detail = assertObject(entry, 'OperatorTaskSupply');
      const supplyId = readOptionalString(detail, WIRE.supplyId);
      return {
        id:
          readOptionalString(detail, WIRE.id) ??
          buildDeterministicId('task-supply', [activityId, supplyId, idx]),
        supplyId,
        supplyName: readOptionalString(detail, WIRE.supplyName),
        quantity: readOptionalNumber(detail, WIRE.quantity),
        unitOfMeasure: readOptionalString(detail, WIRE.unitOfMeasure),
      };
    });

    return {
      activityId,
      cropId: readOptionalNumber(obj, WIRE.cropId),
      cropName: readOptionalString(obj, WIRE.cropName),
      activityType: readString(obj, WIRE.activityType),
      description: readOptionalString(obj, WIRE.description),
      activityDate: readOptionalString(obj, WIRE.activityDate),
      completed: readBoolean(obj, WIRE.completed),
      totalCost: readOptionalNumber(obj, WIRE.totalCost),
      details,
    };
  }

  static decodeOperatorTaskList(raw: unknown): OperatorTaskDto[] {
    return assertArray(raw, 'OperatorTaskList').map((item) =>
      WireMapperService.decodeOperatorTask(item),
    );
  }

  static decodeCropCatalog(raw: unknown): CropCatalogDto[] {
    return assertArray(raw, 'CropCatalog').map((item) => {
      const obj = assertObject(item, 'CropCatalogItem');
      return {
        cropId: readNumber(obj, WIRE.cropId),
        name: readString(obj, WIRE.name),
        cropType: readOptionalString(obj, WIRE.cropType),
      };
    });
  }

  static decodePlotCatalog(raw: unknown): PlotCatalogDto[] {
    return assertArray(raw, 'PlotCatalog').map((item) => {
      const obj = assertObject(item, 'PlotCatalogItem');
      return {
        id: readString(obj, WIRE.id),
        name: readString(obj, WIRE.name),
        areaHectares: readNumber(obj, WIRE.areaHectares),
        soilType: readOptionalString(obj, WIRE.soilType),
        currentCrop: readOptionalString(obj, WIRE.currentCrop),
        inUse: readBoolean(obj, WIRE.inUse),
      };
    });
  }

  static decodeSupplyCatalog(raw: unknown): SupplyCatalogDto[] {
    return assertArray(raw, 'SupplyCatalog').map((item) => {
      const obj = assertObject(item, 'SupplyCatalogItem');
      return {
        id: readString(obj, WIRE.id),
        name: readString(obj, WIRE.name),
        price: readNumber(obj, WIRE.price),
        stock: readNumber(obj, WIRE.stock),
        unitOfMeasure: readString(obj, WIRE.unitOfMeasure),
      };
    });
  }

  static decodeUserCatalog(raw: unknown): UserCatalogDto[] {
    return assertArray(raw, 'UserCatalog').map((item) => {
      const obj = assertObject(item, 'UserCatalogItem');
      return {
        id: readString(obj, WIRE.id),
        firstName: readString(obj, WIRE.firstName),
        lastName: readString(obj, WIRE.lastName),
        role: readOptionalString(obj, WIRE.role),
      };
    });
  }

  static decodeActivityCatalog(raw: unknown): ActivityCatalogDto[] {
    return assertArray(raw, 'ActivityCatalog').map((item) => {
      const obj = assertObject(item, 'ActivityCatalogItem');
      return {
        activityId: readNumber(obj, WIRE.activityId),
        activityType: readString(obj, WIRE.activityType),
        cropName: readOptionalString(obj, WIRE.cropName),
      };
    });
  }
}
