import { useState } from 'react';
import {
  type LayoutChangeEvent,
  type NativeScrollEvent,
  type NativeSyntheticEvent,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';

import { brandSurface, fonts, space, textScale } from '@/theme/tokens';

type WelcomeCard = { question: string; title: string; description: string };

export const welcomeCards: WelcomeCard[] = [
  {
    question: '¿Qué es Tappy?',
    title: 'Cobra fácil. Sigue creciendo.',
    description: 'Cobros CoDi desde tu celular, sin terminal y sin tarjetas.',
  },
  {
    question: '¿En qué te ayudamos?',
    title: 'Cobra en segundos',
    description: 'Escribe el monto y muestra un QR. Tu cliente paga desde la app de su banco.',
  },
  {
    question: '¿Por qué confiar?',
    title: 'Solo cuenta lo que el banco confirma',
    description:
      'El pago va directo a la cuenta de tu comercio. Tappy no guarda tu dinero ni puede moverlo.',
  },
  {
    question: '¿Y después?',
    title: 'Todo queda en orden',
    description:
      'Revisa cada cobro en Historial y lo recibido del día, la semana o el mes en Resumen.',
  },
];

const asSentence = (text: string) => (/[.?!]$/.test(text) ? text : `${text}.`);

const Card = ({ card, index, width }: { card: WelcomeCard; index: number; width: number }) => {
  const position = `${index + 1} de ${welcomeCards.length}`;
  return (
    <View
      testID={`welcome-card-${index + 1}`}
      accessible
      accessibilityLabel={`${card.question} ${asSentence(card.title)} ${card.description} ${position}`}
      style={[styles.card, { width }]}
    >
      <Text maxFontSizeMultiplier={textScale.body} style={styles.question}>
        {card.question}
      </Text>
      <Text
        testID={index === 0 ? 'welcome-title' : `welcome-title-${index + 1}`}
        accessibilityRole="header"
        maxFontSizeMultiplier={textScale.display}
        style={styles.title}
      >
        {card.title}
      </Text>
      <Text maxFontSizeMultiplier={textScale.body} style={styles.description}>
        {card.description}
      </Text>
    </View>
  );
};

const Dot = ({ index, selected }: { index: number; selected: boolean }) => (
  <View
    testID={`welcome-dot-${index + 1}`}
    accessibilityState={{ selected }}
    style={[styles.dot, selected ? styles.dotSelected : styles.dotIdle]}
  />
);

export const WelcomeCards = () => {
  const [width, setWidth] = useState(0);
  const [page, setPage] = useState(0);
  const measure = (event: LayoutChangeEvent) => setWidth(event.nativeEvent.layout.width);
  const settle = (event: NativeSyntheticEvent<NativeScrollEvent>) => {
    const { contentOffset, layoutMeasurement } = event.nativeEvent;
    if (layoutMeasurement.width > 0) {
      setPage(Math.round(contentOffset.x / layoutMeasurement.width));
    }
  };
  return (
    <View style={styles.carousel} onLayout={measure}>
      <ScrollView
        testID="welcome-cards"
        horizontal
        pagingEnabled
        showsHorizontalScrollIndicator={false}
        onMomentumScrollEnd={settle}
      >
        {welcomeCards.map((card, index) => (
          <Card key={card.question} card={card} index={index} width={width} />
        ))}
      </ScrollView>
      <View style={styles.dots}>
        {welcomeCards.map((card, index) => (
          <Dot key={card.question} index={index} selected={index === page} />
        ))}
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  carousel: { gap: space[12] },
  card: { gap: space[12], justifyContent: 'flex-end' },
  question: { fontFamily: fonts.semibold, fontSize: 17, color: brandSurface.accent },
  title: {
    fontFamily: fonts.bold,
    fontSize: 40,
    lineHeight: 43,
    letterSpacing: -1.3,
    transform: [{ translateY: 3 }],
    color: brandSurface.text,
  },
  description: {
    fontFamily: fonts.regular,
    fontSize: 18,
    lineHeight: 26,
    color: brandSurface.muted,
    transform: [{ translateY: 1 }],
  },
  dots: { flexDirection: 'row', alignItems: 'center', gap: space[8], paddingTop: space[8] },
  dot: { height: 10, borderRadius: 5 },
  dotSelected: { width: 28, backgroundColor: brandSurface.text },
  dotIdle: { width: 10, backgroundColor: brandSurface.idle },
});
