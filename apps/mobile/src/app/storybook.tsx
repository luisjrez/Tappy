import StorybookUIRoot from '../../.rnstorybook';

import { CatalogGate } from '@/catalog/catalog-gate';
import { appEnvironment, isCatalogEnabled } from '@/config/runtime';

export default function Storybook() {
  return (
    <CatalogGate
      enabled={isCatalogEnabled(appEnvironment(), process.env.EXPO_PUBLIC_STORYBOOK_ENABLED)}
      Catalog={StorybookUIRoot}
    />
  );
}
