import { useState } from 'react';
import type { IconName } from '@/components/app-icon';
import { ScrollView, StyleSheet, Text, View } from 'react-native';

import { BrandBand } from '@/components/brand-band';
import { ListGroup, ListRow } from '@/components/list-group';
import { fonts, space, textScale } from '@/theme/tokens';
import { useColors } from '@/theme/use-colors';

type Topic = { key: string; icon: IconName; question: string; answer: string };

const topics: Topic[] = [
  {
    key: 'codi',
    icon: 'circle-question-mark',
    question: '¿Qué es CoDi?',
    answer:
      'CoDi es un sistema del Banco de México para cobrar con transferencias: tu cliente escanea el QR y paga desde la app de su banco. No todos los bancos tienen CoDi activo; si tu cliente no lo encuentra, puede pagar de otra forma.',
  },
  {
    key: 'money',
    icon: 'landmark',
    question: '¿A dónde llega el dinero?',
    answer:
      'El pago va directo a la cuenta del comercio que preparó tu administrador. Tappy no guarda tu dinero ni puede moverlo.',
  },
  {
    key: 'received',
    icon: 'circle-check',
    question: '¿Cómo sé que un pago llegó?',
    answer:
      'Solo cuando ves «Pago recibido». Tappy lo muestra cuando lo confirma el banco; una captura de pantalla del cliente no basta.',
  },
  {
    key: 'pending',
    icon: 'clock-3',
    question: 'Un pago sigue pendiente',
    answer:
      '«Pendiente» significa que el banco aún no confirma el pago: no es dinero recibido. Espera en la pantalla del cobro o revísalo después en Historial. Si el QR vence, la app te dice si puedes generar otro.',
  },
  {
    key: 'rejected',
    icon: 'circle-x',
    question: 'El banco rechazó un pago',
    answer:
      'Si el banco rechazó o canceló el pago, no llegó dinero. Pide a tu cliente que lo intente de nuevo o crea un cobro nuevo.',
  },
  {
    key: 'offline',
    icon: 'wifi-off',
    question: 'Me quedé sin conexión',
    answer:
      'Tu cobro no se pierde si te quedas sin conexión o cierras la app. Al volver, Inicio muestra «Tienes un cobro en curso» para que revises su estado antes de cobrar de nuevo.',
  },
];

const TopicRow = ({
  topic,
  expanded,
  onToggle,
}: {
  topic: Topic;
  expanded: boolean;
  onToggle: (key: string) => void;
}) => {
  const colors = useColors();
  const toggle = () => onToggle(topic.key);
  return (
    <ListRow
      testID={`support-topic-${topic.key}`}
      icon={topic.icon}
      label={topic.question}
      expanded={expanded}
      onPress={toggle}
    >
      {expanded ? (
        <Text
          testID={`support-answer-${topic.key}`}
          maxFontSizeMultiplier={textScale.body}
          style={[styles.answer, { color: colors.textSecondary }]}
        >
          {topic.answer}
        </Text>
      ) : null}
    </ListRow>
  );
};

export const SupportTopics = () => {
  const [open, setOpen] = useState<string | null>(null);
  const toggle = (key: string) => setOpen((current) => (current === key ? null : key));
  return (
    <ListGroup title="Temas frecuentes">
      {topics.map((topic) => (
        <TopicRow key={topic.key} topic={topic} expanded={open === topic.key} onToggle={toggle} />
      ))}
    </ListGroup>
  );
};

export const SupportScreen = () => {
  const colors = useColors();
  return (
    <ScrollView
      testID="support-screen"
      style={{ backgroundColor: colors.canvas }}
      contentInsetAdjustmentBehavior="never"
    >
      <BrandBand testID="support-band" title="Ayuda" underStatusBar deco={supportDeco} />
      <View style={styles.content}>
        <SupportTopics />
        <ListGroup title="Contacto">
          <ListRow
            testID="support-contact-pending"
            icon={'message-circle'}
            label="Soporte"
            detail="Aún no hay un canal de soporte publicado. Si necesitas ayuda, pide apoyo al administrador de tu comercio."
          />
        </ListGroup>
      </View>
    </ScrollView>
  );
};

const supportDeco = { top: 80, opacity: 0.1 };

const styles = StyleSheet.create({
  content: { padding: space[24], gap: space[24] },
  answer: { fontFamily: fonts.regular, fontSize: 15, paddingBottom: space[12] },
});
