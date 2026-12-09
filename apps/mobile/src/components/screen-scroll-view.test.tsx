import { render, screen } from '@testing-library/react-native';
import { act } from 'react';
import { Keyboard, type KeyboardEvent, Platform, Text } from 'react-native';

import { SafeAreaProvider } from 'react-native-safe-area-context';

import { ScreenScrollView } from './screen-scroll-view';

type KeyboardListener = (event: KeyboardEvent) => void;

const keyboardEvent = (height: number): KeyboardEvent => {
  const frame = { screenX: 0, screenY: 2000 - height, width: 1080, height };
  return {
    duration: 0,
    easing: 'keyboard',
    endCoordinates: frame,
    startCoordinates: frame,
    isEventFromThisApp: true,
  };
};

const captureKeyboardListeners = () => {
  const listeners = new Map<string, KeyboardListener>();
  jest.spyOn(Keyboard, 'addListener').mockImplementation((eventName, listener) => {
    listeners.set(eventName, listener);
    return { remove: jest.fn() };
  });
  return listeners;
};

const metrics = {
  frame: { x: 0, y: 0, width: 360, height: 640 },
  insets: { top: 24, right: 0, bottom: 48, left: 0 },
};

const renderForm = () =>
  render(
    <SafeAreaProvider initialMetrics={metrics}>
      <ScreenScrollView testID="form" contentContainerStyle={{ padding: 24 }}>
        <Text>Formulario</Text>
      </ScreenScrollView>
    </SafeAreaProvider>,
  );

describe('ScreenScrollView', () => {
  afterEach(() => {
    jest.restoreAllMocks();
  });

  it('keeps the last action above the system navigation area', async () => {
    await renderForm();

    expect(screen.getByTestId('form')).toHaveProp('contentContainerStyle', [
      { padding: 24 },
      { paddingBottom: 72 },
    ]);
  });

  it('leaves room under the content for the Android keyboard so the last action can scroll above it', async () => {
    jest.replaceProperty(Platform, 'OS', 'android');
    const listeners = captureKeyboardListeners();
    await renderForm();

    await act(async () => {
      listeners.get('keyboardDidShow')?.(keyboardEvent(320));
    });
    expect(screen.getByTestId('form')).toHaveProp('contentContainerStyle', [
      { padding: 24 },
      { paddingBottom: 344 },
    ]);

    await act(async () => {
      listeners.get('keyboardDidHide')?.(keyboardEvent(0));
    });
    expect(screen.getByTestId('form')).toHaveProp('contentContainerStyle', [
      { padding: 24 },
      { paddingBottom: 72 },
    ]);
  });
});
