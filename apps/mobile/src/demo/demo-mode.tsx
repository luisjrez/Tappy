import AsyncStorage from '@react-native-async-storage/async-storage';
import { createContext, type ReactNode, useContext, useEffect } from 'react';

import { forgetDemoData } from './demo-storage';

const DemoModeContext = createContext(false);

export const DemoModeProvider = ({ demo, children }: { demo: boolean; children: ReactNode }) => {
  useEffect(() => {
    if (demo) {
      void forgetDemoData(AsyncStorage);
    }
  }, [demo]);
  return <DemoModeContext.Provider value={demo}>{children}</DemoModeContext.Provider>;
};

export const useDemoMode = (): boolean => useContext(DemoModeContext);
