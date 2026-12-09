const labels = new Map<string, string>([
  ['amount_mismatch', 'El monto recibido no coincide con el cobro'],
  ['double_reception', 'Se recibieron dos pagos para este cobro'],
  ['receiver_mismatch', 'El pago llegó a una cuenta distinta'],
  ['unverified_method', 'Método de pago sin verificar'],
  ['unassociated', 'Pago sin cobro identificado'],
  ['conflicting_transfer', 'Transferencia con datos en conflicto'],
  ['incomplete_evidence', 'El banco envió información incompleta'],
  ['sale_not_open', 'Pago a un cobro que ya no estaba abierto'],
]);

export const incidentLabel = (reason: string): string =>
  labels.get(reason) ?? 'Incidencia en revisión';
