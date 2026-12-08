import { receiverStatus } from './receiver-status';

const receiver = {
  beneficiaryName: 'Panadería Aurora SA de CV',
  maskedAccount: '**************4821',
  enabled: true,
  canIssue: true,
  blockedReason: null,
};

describe('receiverStatus', () => {
  it('allows charging only with a current issuing capability', () => {
    expect(receiverStatus({ kind: 'configured', receiver })).toEqual({
      canCharge: true,
      title: 'Listo para cobrar',
      message: 'Los cobros llegan a la cuenta terminada en 4821.',
    });
  });

  it('explains a paused account without exposing provider text', () => {
    expect(
      receiverStatus({
        kind: 'configured',
        receiver: {
          ...receiver,
          enabled: false,
          canIssue: false,
          blockedReason: 'The receiving account is disabled; new charges are blocked',
        },
      }),
    ).toEqual({
      canCharge: false,
      title: 'Cobros en pausa',
      message: 'La cuenta para recibir está pausada. Pide a tu administrador que la active.',
    });
  });

  it('explains a missing account', () => {
    expect(receiverStatus({ kind: 'missing' })).toEqual({
      canCharge: false,
      title: 'Falta la cuenta para recibir',
      message:
        'Tu comercio aún no tiene cuenta para recibir cobros. Pide a tu administrador que la configure.',
    });
  });

  it('blocks charging when the server says it cannot issue for an unknown reason', () => {
    expect(
      receiverStatus({
        kind: 'configured',
        receiver: { ...receiver, canIssue: false, blockedReason: 'something new' },
      }),
    ).toEqual({
      canCharge: false,
      title: 'Cobros en pausa',
      message: 'Por ahora no se pueden crear cobros. Pide ayuda a tu administrador.',
    });
  });
});
