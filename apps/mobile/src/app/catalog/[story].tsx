import { Stack, useLocalSearchParams } from 'expo-router';

import { CatalogGate } from '@/catalog/catalog-gate';
import { VisualStory } from '@/catalog/visual-story';
import { appEnvironment, isCatalogEnabled } from '@/config/runtime';

const StoryFromRoute = () => {
  const { story } = useLocalSearchParams();
  return <VisualStory id={typeof story === 'string' ? story : ''} />;
};

export default function CatalogStory() {
  return (
    <>
      <Stack.Screen options={{ headerShown: false }} />
      <CatalogGate enabled={isCatalogEnabled(appEnvironment())} Catalog={StoryFromRoute} />
    </>
  );
}
