import { saleStatusPresentation } from './sale-status';

describe('saleStatusPresentation', () => {
  it('names every published sale status with text, tone and icon', () => {
    expect(saleStatusPresentation('open')).toEqual({
      label: 'Pendiente',
      tone: 'warning',
      icon: 'pending',
    });
    expect(saleStatusPresentation('paid')).toEqual({
      label: 'Pago recibido',
      tone: 'success',
      icon: 'received',
    });
    expect(saleStatusPresentation('review')).toEqual({
      label: 'En revisión',
      tone: 'error',
      icon: 'review',
    });
  });

  it('never presents an unknown status as received', () => {
    expect(saleStatusPresentation('constructor').label).toBe('Estado desconocido');
    expect(saleStatusPresentation('settled')).toEqual({
      label: 'Estado desconocido',
      tone: 'neutral',
      icon: 'unknown',
    });
  });
});
