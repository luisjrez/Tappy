import type { SymbolViewProps } from 'expo-symbols';
import type { ReactNode } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { AppSymbol } from '@/components/app-symbol';
import { fonts, radius, space, textScale } from '@/theme/tokens';
import { useColors } from '@/theme/use-colors';

type ListGroupProps = { title: string; children: ReactNode };

export const ListGroup = ({ title, children }: ListGroupProps) => {
  const colors = useColors();
  return (
    <View style={styles.group}>
      <Text
        accessibilityRole="header"
        maxFontSizeMultiplier={textScale.body}
        style={[styles.groupTitle, { color: colors.textSecondary }]}
      >
        {title}
      </Text>
      <View style={[styles.card, { backgroundColor: colors.surface, borderColor: colors.border }]}>
        {children}
      </View>
    </View>
  );
};

type ListRowProps = {
  testID: string;
  icon: SymbolViewProps['name'];
  label: string;
  detail?: string;
  tone?: 'default' | 'danger';
  expanded?: boolean;
  onPress?: () => void;
  children?: ReactNode;
};

export const ListRow = ({
  testID,
  icon,
  label,
  detail,
  tone = 'default',
  expanded,
  onPress,
  children,
}: ListRowProps) => {
  const colors = useColors();
  const color = tone === 'danger' ? colors.error : colors.textPrimary;
  const spoken = detail === undefined ? label : `${label}, ${detail}`;
  const content = (
    <>
      <View
        accessibilityElementsHidden
        importantForAccessibility="no-hide-descendants"
        style={[styles.icon, { backgroundColor: colors.subtle }]}
      >
        <AppSymbol
          name={icon}
          size={20}
          tintColor={tone === 'danger' ? colors.error : colors.brand}
        />
      </View>
      <View style={styles.text}>
        <Text maxFontSizeMultiplier={textScale.body} style={[styles.label, { color }]}>
          {label}
        </Text>
        {detail === undefined ? null : (
          <Text
            maxFontSizeMultiplier={textScale.body}
            style={[styles.detail, { color: colors.textSecondary }]}
          >
            {detail}
          </Text>
        )}
      </View>
    </>
  );
  return (
    <View style={[styles.rowWrap, { borderBottomColor: colors.border }]}>
      {onPress === undefined ? (
        <View testID={testID} accessible accessibilityLabel={spoken} style={styles.row}>
          {content}
        </View>
      ) : (
        <Pressable
          testID={testID}
          accessibilityRole="button"
          accessibilityLabel={spoken}
          accessibilityState={expanded === undefined ? undefined : { expanded }}
          onPress={onPress}
          style={styles.row}
        >
          {content}
        </Pressable>
      )}
      {children}
    </View>
  );
};

const styles = StyleSheet.create({
  group: { gap: space[8] },
  groupTitle: { fontFamily: fonts.semibold, fontSize: 15 },
  card: { borderWidth: 1, borderRadius: radius.lg, paddingHorizontal: space[16] },
  rowWrap: { borderBottomWidth: StyleSheet.hairlineWidth },
  row: {
    minHeight: 56,
    paddingVertical: space[12],
    flexDirection: 'row',
    alignItems: 'center',
    gap: space[12],
  },
  icon: {
    width: 32,
    height: 32,
    borderRadius: radius.md,
    alignItems: 'center',
    justifyContent: 'center',
  },
  text: { flex: 1, gap: space[4] },
  label: { fontFamily: fonts.medium, fontSize: 17 },
  detail: { fontFamily: fonts.regular, fontSize: 15 },
});
