export type Receiver = {
  beneficiaryName: string;
  maskedAccount: string;
  enabled: boolean;
  canIssue: boolean;
  blockedReason: string | null;
};

export type ReceiverLookup = { kind: 'configured'; receiver: Receiver } | { kind: 'missing' };

export type ReceiverStatus = {
  canCharge: boolean;
  title: string;
  message: string;
};

export const lastDigits = (maskedAccount: string): string => maskedAccount.replace(/\*/g, '');

export const receiverStatus = (lookup: ReceiverLookup): ReceiverStatus => {
  if (lookup.kind === 'missing') {
    return {
      canCharge: false,
      title: 'Falta la cuenta para recibir',
      message:
        'Tu comercio aún no tiene cuenta para recibir cobros. Pide a tu administrador que la configure.',
    };
  }
  const { receiver } = lookup;
  if (receiver.canIssue) {
    return {
      canCharge: true,
      title: 'Listo para cobrar',
      message: `Los cobros llegan a la cuenta terminada en ${lastDigits(receiver.maskedAccount)}.`,
    };
  }
  return {
    canCharge: false,
    title: 'Cobros en pausa',
    message: receiver.enabled
      ? 'Por ahora no se pueden crear cobros. Pide ayuda a tu administrador.'
      : 'La cuenta para recibir está pausada. Pide a tu administrador que la active.',
  };
};
