import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { decodeCropActivity, toActivityWirePayload } from '../features/activities/services/activityService';
import {
  decodeWorkerAssignment,
  toAssignmentWirePayload,
} from '../features/assignments/services/assignmentService';
import { decodeGeneralDashboard } from '../features/dashboard/services/analyticsService';
import { decodeHarvest, toHarvestWirePayload } from '../features/harvests/services/harvestService';
import { decodePlot } from '../features/plots/services/plotService';
import { mapPlotToDraft, validatePlotDraft } from '../features/plots/utils/plotValidation';
import { decodeSupply, toSupplyWirePayload } from '../features/supplies/services/supplyService';
import { validateSupplyDraft } from '../features/supplies/utils/supplyValidation';
import { decodeUser, toUserWirePayload } from '../features/users/services/userService';
import { validateUserDraft } from '../features/users/utils/userValidation';
import { formatCurrency, formatDate, formatKilos, formatPercent } from '../shared/utils/formatters';

describe('formatters', () => {
  it('formats dates, currency, kilos, and percentages consistently', () => {
    assert.equal(formatDate('2026-05-14'), '14/05/2026');
    assert.equal(formatDate(null), '-');
    assert.match(formatCurrency(1250.5), /^S\/\. 1[,.]250[.,]50$/);
    assert.equal(formatKilos(150.25), '150.25 kg');
    assert.equal(formatPercent(18.5, 1), '18.5%');
  });
});

describe('supply validation and wire mapping', () => {
  it('rejects invalid price or decimal/negative stock', () => {
    const invalidPrice = validateSupplyDraft({
      name: 'Urea',
      description: '',
      unitPrice: 'abc',
      stock: '10',
      unitOfMeasure: 'kg',
      supplyType: 'FERTILIZANTE',
      supplier: '',
      presentation: '',
    });
    assert.ok(invalidPrice.error);

    const decimalStock = validateSupplyDraft({
      name: 'Urea',
      description: '',
      unitPrice: '45.5',
      stock: '10.5',
      unitOfMeasure: 'kg',
      supplyType: 'FERTILIZANTE',
      supplier: '',
      presentation: '',
    });
    assert.ok(decimalStock.error);
  });

  it('decodes backend Spanish fields into English domain model and maps back', () => {
    const supply = decodeSupply({
      'idInsumo': 'INS-001',
      'nombre': 'Urea 46%',
      'precio': 120.5,
      'stock': 40,
      'unidadMedida': 'saco',
      'tipoInsumo': 'FERTILIZANTE',
      'estado': true,
    });
    assert.equal(supply.id, 'INS-001');
    assert.equal(supply.unitPrice, 120.5);
    assert.equal(supply.active, true);

    const wire = toSupplyWirePayload({
      name: 'Urea 46%',
      description: 'Granulada',
      unitPrice: 120.5,
      stock: 40,
      unitOfMeasure: 'saco',
      supplyType: 'FERTILIZANTE',
      supplier: 'Fertisur',
      presentation: '50kg',
    });
    assert.equal(wire.nombre, 'Urea 46%');
    assert.equal(wire.precio, 120.5);
  });
});

describe('plot editing preservation and validation', () => {
  it('preserves areaHectares=0 when editing without silently overwriting with 1.0', () => {
    const plot = decodePlot({
      'idParcela': 'PARC-001',
      'nombre': 'Lote Sur',
      'areaHectareas': 0,
      'tipoSuelo': 'Franco',
      'estadoRiego': 'Pendiente',
      'estado': true,
    });
    const draft = mapPlotToDraft(plot);
    assert.equal(draft.areaHectares, '0');

    const validation = validatePlotDraft(draft);
    assert.ok(validation.error);
  });
});

describe('user validation and password handling', () => {
  it('requires password >= 6 on create and omits empty password on edit', () => {
    const createShort = validateUserDraft(
      {
        firstName: 'Ana',
        lastName: 'Felix',
        email: 'ana@agropacayales.com',
        password: '123',
        role: 'ADMIN',
        phone: '',
        birthDate: '',
        hireDate: '',
      },
      false,
    );
    assert.ok(createShort.error);

    const editWithoutPassword = validateUserDraft(
      {
        firstName: 'Ana',
        lastName: 'Felix',
        email: 'ana@agropacayales.com',
        password: '',
        role: 'ADMIN',
        phone: '',
        birthDate: '',
        hireDate: '',
      },
      true,
    );
    assert.equal(editWithoutPassword.error, undefined);
    assert.ok(editWithoutPassword.data);

    const wire = toUserWirePayload(editWithoutPassword.data);
    assert.equal('password' in wire, false);

    const decoded = decodeUser({
      'idUsuario': 'USR-1',
      'nombre': 'Ana',
      'apellido': 'Felix',
      'correo': 'ana@agropacayales.com',
      'rol': 'ADMIN',
      'estado': true,
    });
    assert.equal(decoded.firstName, 'Ana');
  });
});

describe('transactional decoders and mappers', () => {
  it('decodes harvests, activities, assignments, and analytics without any casts', () => {
    const harvest = decodeHarvest({
      'idHarvest': 12,
      'fechaCosecha': '2026-05-01',
      'responsable': 'Ing. Ramos',
      'estado': true,
      'detalles': [{ 'idDetalleHarvest': 1, 'idCultivo': 3, 'kilosOptimos': 90, 'kilosMerma': 10 }],
    });
    assert.equal(harvest.details[0].spoilagePercentage, 10);
    assert.equal(
      toHarvestWirePayload({
        supervisor: 'Ing. Ramos',
        harvestDate: '2026-05-01',
        details: [{ cropId: 3, optimalKilos: 90, spoilageKilos: 10 }],
      })['responsable'],
      'Ing. Ramos',
    );

    const activity = decodeCropActivity({
      'idActividad': 7,
      'idCultivo': 2,
      'tipoActividad': 'Control Fitosanitario',
      'costoTotal': 250,
      'estado': true,
      'completado': false,
      'detalles': [{ 'idInsumo': 'INS-1', 'cantidad': 2, 'precioUnitario': 125, 'subtotal': 250 }],
    });
    assert.equal(activity.id, 7);
    assert.equal(
      toActivityWirePayload({
        cropId: 2,
        activityType: 'Control Fitosanitario',
        details: [{ supplyId: 'INS-1', quantity: 2 }],
      })['idCultivo'],
      2,
    );

    const assignment = decodeWorkerAssignment({
      'idAsignacion': 9,
      'idActividad': 7,
      'fechaAsignacion': '2026-05-02',
      'horasTrabajadas': 8,
      'costoTotalManoObra': 120,
      'estado': true,
      'detalles': [{ 'idUsuario': 'USR-1', 'costoManoObra': 120 }],
    });
    assert.equal(assignment.totalLaborCost, 120);
    assert.equal(
      toAssignmentWirePayload({
        activityId: 7,
        hoursWorked: 8,
        details: [{ userId: 'USR-1', laborCost: 120 }],
      })['horasTrabajadas'],
      8,
    );

    const dashboard = decodeGeneralDashboard({
      'success': true,
      'data': {
        'cards': {
          'kilos_cosechados': 5000,
          'eficiencia_cosecha_pct': 92.5,
          'valor_inventario': 15000,
          'insumos_stock_critico': 2,
          'tasa_cumplimiento_actividades_pct': 88,
          'costo_total_mano_obra': 4500,
          'usuarios_activos': 12,
        },
        'grafico_circular': [{ categoria: 'Insumos', monto: 15000 }],
        'grafico_barras': [{ 'cultivo': 'Palta Hass', 'kilos_optimos': 4600, 'kilos_merma': 400, 'tasa_merma_pct': 8 }],
        'tabla': [{ 'id_insumo': 'INS-1', 'nombre': 'Urea', 'cantidad_consumida': 10, 'gasto_total': 1200, 'stock_actual': 25 }],
      },
    });
    assert.equal(dashboard?.cards.harvestedKilos, 5000);
    assert.equal(dashboard?.topConsumedSupplies[0].supplyId, 'INS-1');
  });
});
