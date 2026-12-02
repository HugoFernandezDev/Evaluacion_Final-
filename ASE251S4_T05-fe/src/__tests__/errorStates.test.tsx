import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { renderToStaticMarkup } from 'react-dom/server';
import { NewHarvestAlerts } from '../features/harvests/components/NewHarvestAlerts';
import { validateSupplyDraft } from '../features/supplies/utils/supplyValidation';
import { EMPTY_USER_DRAFT, validateUserDraft } from '../features/users/utils/userValidation';

describe('Estados de error en la interfaz', () => {
  it('muestra el error del servidor como alerta y avisa que los datos se conservan', () => {
    const html = renderToStaticMarkup(
      <NewHarvestAlerts submitError="Servicio no disponible" showValidationWarning={false} />,
    );
    assert.match(html, /role="alert"/);
    assert.match(html, /Servicio no disponible/);
    assert.match(html, /se han conservado intactos/);
    assert.doesNotMatch(html, /corrija los campos/);
  });

  it('muestra la advertencia de validación cuando hay campos inválidos', () => {
    const html = renderToStaticMarkup(<NewHarvestAlerts submitError={null} showValidationWarning />);
    assert.match(html, /role="alert"/);
    assert.match(html, /corrija los campos marcados/);
  });

  it('no muestra alertas cuando no hay errores', () => {
    const html = renderToStaticMarkup(
      <NewHarvestAlerts submitError={null} showValidationWarning={false} />,
    );
    assert.equal(html, '');
  });
});

describe('Validación de formularios administrativos', () => {
  it('rechaza un tipo de insumo fuera del catálogo', () => {
    const result = validateSupplyDraft({
      name: 'Urea',
      description: '',
      unitPrice: '10',
      stock: '5',
      unitOfMeasure: 'kg',
      supplyType: 'DESCONOCIDO',
      supplier: '',
      presentation: '',
    });
    assert.equal(result.field, 'supplyType');
  });

  it('rechaza una fecha de ingreso futura', () => {
    const result = validateUserDraft(
      {
        ...EMPTY_USER_DRAFT,
        firstName: 'Ana',
        lastName: 'Pérez',
        email: 'ana@example.com',
        password: 'secreto1',
        hireDate: '2999-01-01',
      },
      false,
    );
    assert.equal(result.field, 'hireDate');
  });
});
