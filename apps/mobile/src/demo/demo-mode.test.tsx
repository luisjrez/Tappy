import AsyncStorage from '@react-native-async-storage/async-storage';
import { render, screen, waitFor } from '@testing-library/react-native';
import { Text } from 'react-native';

import { DemoModeProvider } from './demo-mode';

const Welcome = () => <Text testID="welcome-screen">Bienvenida</Text>;

describe('DemoModeProvider', () => {
  beforeEach(async () => {
    await AsyncStorage.clear();
  });

  it('starts every demo launch without the local charges of an earlier one', async () => {
    await AsyncStorage.multiSet([
      ['tappy.charge-recovery.demo.demo-operator', '{"activeSaleId":"demo-sale-old-000010"}'],
      ['tappy.charge-recovery.development.ref-a', '{"activeSaleId":"sale-a"}'],
    ]);

    await render(
      <DemoModeProvider demo>
        <Welcome />
      </DemoModeProvider>,
    );

    await waitFor(async () =>
      expect(await AsyncStorage.getAllKeys()).toEqual(['tappy.charge-recovery.development.ref-a']),
    );
  });

  it('keeps local charges when the app is not a demo', async () => {
    await AsyncStorage.setItem('tappy.charge-recovery.demo.demo-operator', '{}');

    await render(
      <DemoModeProvider demo={false}>
        <Welcome />
      </DemoModeProvider>,
    );

    expect(screen.getByTestId('welcome-screen')).toBeOnTheScreen();
    expect(await AsyncStorage.getAllKeys()).toEqual(['tappy.charge-recovery.demo.demo-operator']);
  });
});
