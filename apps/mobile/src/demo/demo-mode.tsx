import { createContext, type ReactNode, useContext } from 'react';

const DemoModeContext = createContext(false);

export const DemoModeProvider = ({ demo, children }: { demo: boolean; children: ReactNode }) => (
  <DemoModeContext.Provider value={demo}>{children}</DemoModeContext.Provider>
);

export const useDemoMode = (): boolean => useContext(DemoModeContext);
