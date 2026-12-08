import { renderRouter, screen } from 'expo-router/testing-library';
import { Text } from 'react-native';

import { CatalogGate } from './catalog-gate';

const FakeCatalog = () => <Text testID="catalog-root">Catálogo</Text>;
const Home = () => <Text testID="home-root">Inicio</Text>;

describe('CatalogGate', () => {
  it('sends operating builds back home without rendering the catalog', async () => {
    await renderRouter(
      { index: Home, storybook: () => <CatalogGate enabled={false} Catalog={FakeCatalog} /> },
      { initialUrl: '/storybook' },
    );

    expect(await screen.findByTestId('home-root')).toBeOnTheScreen();
    expect(screen).toHavePathname('/');
    expect(screen.queryByTestId('catalog-root')).toBeNull();
  });

  it('shows the catalog in a development build that enables it', async () => {
    await renderRouter(
      { index: Home, storybook: () => <CatalogGate enabled Catalog={FakeCatalog} /> },
      { initialUrl: '/storybook' },
    );

    expect(screen.getByTestId('catalog-root')).toBeOnTheScreen();
  });
});
