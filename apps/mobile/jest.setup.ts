jest.mock('expo-crypto', () => ({ randomUUID: () => crypto.randomUUID() }));

jest.mock('@react-native-async-storage/async-storage', () =>
  require('@react-native-async-storage/async-storage/jest/async-storage-mock'),
);

jest.mock('react-native-qrcode-svg', () => {
  const { createElement } = require('react');
  const { View } = require('react-native');
  return ({ value }: { value: string }) =>
    createElement(View, { testID: 'payment-qr-code', value });
});
