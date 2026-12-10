import { Stack, useLocalSearchParams } from 'expo-router';
import { lazy, Suspense } from 'react';

import { CatalogGate } from '@/catalog/catalog-gate';
import { appEnvironment, isCatalogEnabled } from '@/config/runtime';

const VisualStory = lazy(async () => {
  const catalog = await import('@/catalog/visual-story');
  return { default: catalog.VisualStory };
});

const StoryFromRoute = () => {
  const { story } = useLocalSearchParams();
  return (
    <Suspense fallback={null}>
      <VisualStory id={typeof story === 'string' ? story : ''} />
    </Suspense>
  );
};

export default function CatalogStory() {
  return (
    <>
      <Stack.Screen options={{ headerShown: false }} />
      <CatalogGate enabled={isCatalogEnabled(appEnvironment())} Catalog={StoryFromRoute} />
    </>
  );
}
