import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { WireMapperService } from '../services/wire-mapper.service';
import type { SupplyWriteDto, UserWriteDto } from '../types';
import { requireKind } from '../utils/entities';

const SUPPLY_PAYLOAD: SupplyWriteDto = {
  name: 'Urea Agrícola',
  price: 125.5,
  stock: 40,
  supplyType: 'FERTILIZANTE',
  unitOfMeasure: 'kg',
};

const USER_PAYLOAD: UserWriteDto = {
  firstName: 'Ana',
  lastName: 'Pérez',
  email: 'ana@agropacayales.pe',
  role: 'OPERARIO',
};

describe('Typed payload and record narrowing', () => {
  it('encodes a payload that matches its module', () => {
    const wire = WireMapperService.encodeMasterPayload('supplies', SUPPLY_PAYLOAD);
    assert.equal(Object.values(wire).includes('Urea Agrícola'), true);
  });

  it('rejects a payload sent to a module of another type', () => {
    assert.throws(
      () => WireMapperService.encodeMasterPayload('supplies', USER_PAYLOAD),
      /no corresponde al módulo supplies/,
    );
  });

  it('narrows a record by kind and rejects a record of another kind', () => {
    const record = WireMapperService.decodeMasterList('supplies', [
      { id: 's1', nombre: 'Urea', precio: 10, stock: 5, tipoInsumo: 'FERTILIZANTE', unidadMedida: 'kg' },
    ])[0];

    assert.equal(requireKind(record, 'supplies').kind, 'supplies');
    assert.throws(() => requireKind(record, 'users'), /no corresponde al módulo users/);
  });
});
