export type StatusTone = 'success' | 'warning' | 'error' | 'neutral';

export type StatusIcon = 'pending' | 'received' | 'review' | 'unknown';

export type StatusPresentation = {
  label: string;
  tone: StatusTone;
  icon: StatusIcon;
};

const presentations = new Map<string, StatusPresentation>([
  ['open', { label: 'Pendiente', tone: 'warning', icon: 'pending' }],
  ['paid', { label: 'Pago recibido', tone: 'success', icon: 'received' }],
  ['review', { label: 'En revisión', tone: 'error', icon: 'review' }],
]);

const unknownStatus: StatusPresentation = {
  label: 'Estado desconocido',
  tone: 'neutral',
  icon: 'unknown',
};

export const saleStatusPresentation = (status: string): StatusPresentation =>
  presentations.get(status) ?? unknownStatus;
