import { incidentLabel } from './incident';

describe('incidentLabel', () => {
  it.each([
    ['amount_mismatch', 'El monto recibido no coincide con el cobro'],
    ['double_reception', 'Se recibieron dos pagos para este cobro'],
    ['receiver_mismatch', 'El pago llegó a una cuenta distinta'],
    ['unverified_method', 'Método de pago sin verificar'],
  ])('names %s in plain Spanish', (reason, label) => {
    expect(incidentLabel(reason)).toBe(label);
  });

  it('never shows an unknown reason as resolved or exact', () => {
    expect(incidentLabel('something_new')).toBe('Incidencia en revisión');
    expect(incidentLabel('constructor')).toBe('Incidencia en revisión');
  });
});
