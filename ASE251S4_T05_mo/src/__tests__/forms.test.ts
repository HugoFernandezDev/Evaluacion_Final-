import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import type { FieldDefinition } from '../types';
import {
  createEmptyValues,
  parseBoolean,
  parseDecimal,
  parseInteger,
  validateFields,
} from '../utils/forms';

const SUPPLY_FIELDS: FieldDefinition[] = [
  { key: 'name', label: 'Nombre', type: 'text', required: true, maxLength: 50 },
  { key: 'price', label: 'Precio (S/)', type: 'decimal', required: true, min: 0.01, max: 50000 },
  { key: 'stock', label: 'Stock', type: 'integer', required: true, min: 0 },
  { key: 'email', label: 'Correo', type: 'email' },
  { key: 'password', label: 'Contraseña', type: 'password', requiredOnCreate: true },
  { key: 'recordDate', label: 'Fecha', type: 'date' },
  { key: 'inUse', label: 'En uso', type: 'boolean' },
];

describe('Form validation and value parsing', () => {
  it('accepts a valid creation form and parses numeric and boolean fields', () => {
    const values = {
      name: 'Urea Agrícola',
      price: '125.50',
      stock: '40',
      email: 'almacen@agropacayales.pe',
      password: 'Password123!',
      recordDate: '2026-11-23',
      inUse: 'true',
    };

    const errors = validateFields(SUPPLY_FIELDS, values, false);
    assert.deepEqual(errors, {});
    assert.equal(parseDecimal(values, 'price'), 125.5);
    assert.equal(parseInteger(values, 'stock'), 40);
    assert.equal(parseBoolean(values, 'inUse'), true);
  });

  it('rejects missing required fields and invalid numeric, email, or date inputs', () => {
    const values = {
      ...createEmptyValues(SUPPLY_FIELDS),
      price: '-5',
      stock: '12.5',
      email: 'invalid-email',
      recordDate: '23/11/2026',
    };

    const errors = validateFields(SUPPLY_FIELDS, values, false);
    assert.equal(errors.name, 'Nombre es obligatorio');
    assert.equal(errors.password, 'Contraseña es obligatorio');
    assert.equal(errors.price, 'Debe ser mayor o igual a 0.01');
    assert.equal(errors.stock, 'Ingrese un número entero');
    assert.equal(errors.email, 'Correo no válido');
    assert.equal(errors.recordDate, 'Use el formato AAAA-MM-DD');
  });

  it('rejects non-finite numeric input such as Infinity and keeps the raw value untouched', () => {
    const baseValues = {
      ...createEmptyValues(SUPPLY_FIELDS),
      name: 'Urea',
      stock: '10',
    };

    for (const rawPrice of ['Infinity', '-Infinity', '1e999']) {
      const values = { ...baseValues, price: rawPrice };
      const errors = validateFields(SUPPLY_FIELDS, values, false);
      assert.equal(errors.price, 'Ingrese un número válido');
      assert.equal(values.price, rawPrice);
    }

    const infiniteStock = validateFields(SUPPLY_FIELDS, { ...baseValues, price: '5', stock: 'Infinity' }, false);
    assert.equal(infiniteStock.stock, 'Ingrese un número válido');
  });

  it('allows empty password during edit mode when password is only required on create', () => {
    const editValues = {
      ...createEmptyValues(SUPPLY_FIELDS),
      name: 'Fosfatos',
      price: '80',
      stock: '10',
      password: '',
    };

    const editErrors = validateFields(SUPPLY_FIELDS, editValues, true);
    assert.equal(editErrors.password, undefined);
    assert.deepEqual(editErrors, {});
  });

  it('rejects option values that are not part of the allowed list', () => {
    const optionFields: FieldDefinition[] = [
      { key: 'unit', label: 'Unidad', type: 'options', required: true, options: ['kg', 'litro'] },
    ];

    assert.deepEqual(validateFields(optionFields, { unit: 'kg' }, false), {});
    assert.equal(
      validateFields(optionFields, { unit: 'tonelada' }, false).unit,
      'Seleccione una opción válida de Unidad',
    );
  });
});
