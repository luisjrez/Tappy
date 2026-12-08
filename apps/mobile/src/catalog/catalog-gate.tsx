import { Redirect } from 'expo-router';
import type { ComponentType } from 'react';

type CatalogGateProps = {
  enabled: boolean;
  Catalog: ComponentType;
};

export const CatalogGate = ({ enabled, Catalog }: CatalogGateProps) =>
  enabled ? <Catalog /> : <Redirect href="/" />;
