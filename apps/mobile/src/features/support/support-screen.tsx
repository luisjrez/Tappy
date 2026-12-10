import { useRouter } from 'expo-router';
import { ScrollView, StyleSheet, View } from 'react-native';

import { BrandBand } from '@/components/brand-band';
import { ListGroup, ListRow } from '@/components/list-group';
import { space } from '@/theme/tokens';
import { useColors } from '@/theme/use-colors';

import { type HelpTopic, helpTopics } from './topics';

const TopicRow = ({ topic, onOpen }: { topic: HelpTopic; onOpen: (key: string) => void }) => {
  const open = () => onOpen(topic.key);
  return (
    <ListRow
      testID={`support-topic-${topic.key}`}
      icon={topic.icon}
      label={topic.question}
      onPress={open}
    />
  );
};

export const SupportBody = ({ onOpen }: { onOpen: (key: string) => void }) => (
  <View style={styles.content}>
    <ListGroup testID="support-group-topics" title="Temas frecuentes">
      {helpTopics.map((topic) => (
        <TopicRow key={topic.key} topic={topic} onOpen={onOpen} />
      ))}
    </ListGroup>
    <ListGroup title="Contacto">
      <ListRow
        testID="support-contact-pending"
        icon="message-circle"
        label="Soporte"
        detail="Aún no hay un canal de soporte publicado. Si necesitas ayuda, pide apoyo al administrador de tu comercio."
      />
    </ListGroup>
  </View>
);

export const SupportScreen = () => {
  const colors = useColors();
  const router = useRouter();
  const openTopic = (topic: string) =>
    router.push({ pathname: '/support/[topic]', params: { topic } });
  return (
    <ScrollView
      testID="support-screen"
      style={{ backgroundColor: colors.canvas }}
      contentInsetAdjustmentBehavior="never"
    >
      <BrandBand testID="support-band" title="Ayuda" underStatusBar deco={supportDeco} />
      <SupportBody onOpen={openTopic} />
    </ScrollView>
  );
};

const supportDeco = { top: 80, opacity: 0.1 };

const styles = StyleSheet.create({
  content: {
    gap: 28,
    paddingTop: space[20],
    paddingHorizontal: space[20],
    paddingBottom: space[16],
  },
});
