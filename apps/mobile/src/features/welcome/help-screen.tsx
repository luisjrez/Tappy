import { useRouter } from 'expo-router';
import { ScrollView } from 'react-native';

import { FormBand } from '@/components/form-band';
import { SupportBody } from '@/features/support/support-screen';
import { useColors } from '@/theme/use-colors';

export const HelpScreen = () => {
  const colors = useColors();
  const router = useRouter();
  const goBack = () => router.back();
  const openTopic = (topic: string) =>
    router.push({ pathname: '/help/[topic]', params: { topic } });
  return (
    <ScrollView
      testID="help-screen"
      style={{ backgroundColor: colors.canvas }}
      contentInsetAdjustmentBehavior="never"
    >
      <FormBand testID="help-list" title="Ayuda" onBack={goBack} />
      <SupportBody onOpen={openTopic} />
    </ScrollView>
  );
};
