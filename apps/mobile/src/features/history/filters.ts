import type { LabelProps } from '@expo/ui/swift-ui';

type SFSymbol = NonNullable<LabelProps['systemImage']>;

export type Filter = { key: string; label: string; status: string | null; symbol: SFSymbol };

export const filters: Filter[] = [
  { key: 'all', label: 'Todos', status: null, symbol: 'list.bullet' },
  { key: 'paid', label: 'Pagados', status: 'paid', symbol: 'checkmark.circle' },
  { key: 'open', label: 'Pendientes', status: 'open', symbol: 'clock' },
  { key: 'review', label: 'En revisión', status: 'review', symbol: 'exclamationmark.triangle' },
];

export const filterLabel = (key: string): string =>
  (filters.find((option) => option.key === key) ?? filters[0]).label;
