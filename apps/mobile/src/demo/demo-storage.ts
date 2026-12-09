type DemoKeyStorage = {
  getAllKeys: () => Promise<readonly string[]>;
  multiRemove: (keys: readonly string[]) => Promise<void>;
};

const isDemoKey = (key: string): boolean => key.startsWith('tappy.') && key.includes('.demo.');

export const forgetDemoData = async (storage: DemoKeyStorage): Promise<void> => {
  const keys = await storage.getAllKeys();
  await storage.multiRemove(keys.filter(isDemoKey));
};
