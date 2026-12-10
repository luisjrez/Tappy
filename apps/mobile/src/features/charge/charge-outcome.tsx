import { useContext } from 'react';
import { Image, Pressable, StyleSheet, Text, View } from 'react-native';
import { SafeAreaInsetsContext } from 'react-native-safe-area-context';

import { AppIcon, type IconName } from '@/components/app-icon';
import { bandTop } from '@/components/band-top';
import { fonts, space, textScale } from '@/theme/tokens';
import { useColors } from '@/theme/use-colors';
import { useLargeText } from '@/theme/use-large-text';

export type OutcomeTone = 'expired' | 'offline';

export type Fact = { testID: string; label: string; value: string; wide?: boolean };

const outcomeArt = {
  expired: require('../../../assets/illustrations/expired-qr.png'),
  offline: require('../../../assets/illustrations/offline-bank.png'),
};

type OutcomeHeroProps = { tone: OutcomeTone; onClose: () => void };

export const OutcomeHero = ({ tone, onClose }: OutcomeHeroProps) => {
  const colors = useColors();
  const insets = useContext(SafeAreaInsetsContext);
  return (
    <View
      testID={`charge-outcome-hero-${tone}`}
      style={[
        styles.hero,
        {
          backgroundColor: tone === 'expired' ? colors.expiredHero : colors.offlineHero,
          paddingTop: bandTop(insets?.top ?? 0),
        },
      ]}
    >
      <View style={styles.nav}>
        <Pressable
          testID="charge-detail-close"
          accessibilityRole="button"
          accessibilityLabel="Cerrar"
          onPress={onClose}
          style={[styles.close, { backgroundColor: colors.closeFill }]}
        >
          <AppIcon name={'x'} size={22} color={colors.textPrimary} />
        </Pressable>
      </View>
      <View style={styles.artWrap}>
        <Image source={outcomeArt[tone]} style={styles.art} />
      </View>
    </View>
  );
};

type FactGridProps = { facts: Fact[]; labelSize: number; rowGap: number };

const rowsOf = (facts: Fact[], perRow: number): Fact[][] =>
  facts.reduce<Fact[][]>((rows, fact) => {
    const last = rows.at(-1);
    const fits = last !== undefined && last.length < perRow && !last[0].wide && !fact.wide;
    if (fits) {
      last.push(fact);
    } else {
      rows.push([fact]);
    }
    return rows;
  }, []);

const FactCell = ({ fact, labelSize }: { fact: Fact; labelSize: number }) => {
  const colors = useColors();
  return (
    <View testID={fact.testID} accessible style={styles.cell}>
      <Text
        maxFontSizeMultiplier={textScale.body}
        style={[styles.cellLabel, { fontSize: labelSize, color: colors.textSecondary }]}
      >
        {fact.label}
      </Text>
      <Text
        maxFontSizeMultiplier={textScale.body}
        style={[styles.cellValue, { color: colors.textPrimary }]}
      >
        {fact.value}
      </Text>
    </View>
  );
};

export const FactGrid = ({ facts, labelSize, rowGap }: FactGridProps) => {
  const largeText = useLargeText();
  return (
    <View style={{ gap: rowGap }}>
      {rowsOf(facts, largeText ? 1 : 2).map((row) => (
        <View key={row[0].testID} style={styles.factsRow}>
          {row.map((fact) => (
            <View key={fact.testID} style={styles.factCell}>
              <FactCell fact={fact} labelSize={labelSize} />
            </View>
          ))}
        </View>
      ))}
    </View>
  );
};

type OutcomeTip = { icon: IconName; text: string };

type OutcomeBodyProps = {
  testID: string;
  tone: OutcomeTone;
  status: { icon: IconName; text: string };
  title: string;
  message: string;
  facts: Fact[];
  tip?: OutcomeTip;
};

export const OutcomeBody = ({
  testID,
  tone,
  status,
  title,
  message,
  facts,
  tip,
}: OutcomeBodyProps) => {
  const colors = useColors();
  const statusColor = tone === 'expired' ? colors.warning : colors.info;
  return (
    <View testID={testID} style={styles.body}>
      <View testID="charge-outcome-status" accessible style={styles.statusLine}>
        <AppIcon name={status.icon} size={20} color={statusColor} />
        <Text
          maxFontSizeMultiplier={textScale.body}
          style={[styles.statusText, { color: statusColor }]}
        >
          {status.text}
        </Text>
      </View>
      <Text
        accessibilityRole="header"
        maxFontSizeMultiplier={textScale.display}
        style={[styles.title, { color: colors.textPrimary }]}
      >
        {title}
      </Text>
      <Text
        maxFontSizeMultiplier={textScale.body}
        style={[styles.message, { color: colors.textSecondary }]}
      >
        {message}
      </Text>
      <View style={tone === 'expired' ? styles.factsGapWide : styles.factsGap} />
      <FactGrid facts={facts} labelSize={15} rowGap={tone === 'expired' ? 22 : 20} />
      {tip === undefined ? null : (
        <View testID="charge-outcome-tip" accessible style={styles.tip}>
          <AppIcon name={tip.icon} size={20} color={colors.brand} />
          <Text
            maxFontSizeMultiplier={textScale.body}
            style={[styles.tipText, { color: colors.textPrimary }]}
          >
            {tip.text}
          </Text>
        </View>
      )}
    </View>
  );
};

const styles = StyleSheet.create({
  hero: { paddingBottom: space[8] },
  nav: {
    height: 52,
    paddingHorizontal: space[16],
    flexDirection: 'row',
    justifyContent: 'flex-end',
    alignItems: 'center',
  },
  close: {
    width: 44,
    height: 44,
    borderRadius: 22,
    alignItems: 'center',
    justifyContent: 'center',
  },
  artWrap: { alignItems: 'center', paddingBottom: space[8] },
  art: { width: 260, height: 180 },
  body: { gap: 10 },
  statusLine: { flexDirection: 'row', alignItems: 'center', gap: space[8] },
  statusText: { fontFamily: fonts.semibold, fontSize: 16, flexShrink: 1 },
  title: { fontFamily: fonts.bold, fontSize: 26, letterSpacing: -0.5, lineHeight: 31 },
  message: { fontFamily: fonts.regular, fontSize: 17, lineHeight: 25 },
  factsGapWide: { height: 14 },
  factsGap: { height: 12 },
  factsRow: { flexDirection: 'row', gap: space[16] },
  factCell: { flex: 1 },
  cell: { gap: space[4] },
  cellLabel: { fontFamily: fonts.medium },
  cellValue: { fontFamily: fonts.semibold, fontSize: 17 },
  tip: { flexDirection: 'row', gap: 10, paddingTop: 18 },
  tipText: { fontFamily: fonts.medium, fontSize: 16, lineHeight: 22, flex: 1 },
});
