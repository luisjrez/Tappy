jest.mock('expo-crypto', () => ({ randomUUID: () => crypto.randomUUID() }));

jest.mock('@react-native-async-storage/async-storage', () =>
  require('@react-native-async-storage/async-storage/jest/async-storage-mock'),
);
