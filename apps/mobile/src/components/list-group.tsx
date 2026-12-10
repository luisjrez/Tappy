import type { ReactNode } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { AppIcon, type IconName } from '@/components/app-icon';
import { fonts, radius, space, textScale } from '@/theme/tokens';
import { useColors } from '@/theme/use-colors';

type ListGroupProps = { testID?: string; title?: string; children: ReactNode };

export const ListGroup = ({ testID, title, children }: ListGroupProps) => {
  const colors = useColors();
  return (
    <View style={styles.group}>
      {title === undefined ? null : (
        <Text
          accessibilityRole="header"
          maxFontSizeMultiplier={textScale.body}
          style={[styles.groupTitle, { color: colors.textSecondary }]}
        >
          {title}
        </Text>
      )}
      <View testID={testID} style={[styles.card, { backgroundColor: colors.surface }]}>
        <View style={styles.rows}>{children}</View>
      </View>
    </View>
  );
};

type ListRowProps = {
  testID: string;
  icon: IconName;
  label: string;
  detail?: string;
  tone?: 'default' | 'danger';
  onPress?: () => void;
};

export const ListRow = ({
  testID,
  icon,
  label,
  detail,
  tone = 'default',
  onPress,
}: ListRowProps) => {
  const colors = useColors();
  const danger = tone === 'danger';
  const color = danger ? colors.error : colors.textPrimary;
  const spoken = detail === undefined ? label : `${label}, ${detail}`;
  const content = (
    <>
      <View
        style={[styles.icon, { backgroundColor: danger ? colors.errorTint : colors.brandTint }]}
      >
        <AppIcon name={icon} size={18} color={danger ? colors.error : colors.brand} />
      </View>
      <View style={[styles.body, { borderBottomColor: colors.border }]}>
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
        {onPress === undefined || danger ? null : (
          <AppIcon
            testID={`${testID}-chevron`}
            name="chevron-right"
            size={18}
            color={colors.textSecondary}
          />
        )}
      </View>
    </>
  );
  return onPress === undefined ? (
    <View testID={testID} accessible accessibilityLabel={spoken} style={styles.row}>
      {content}
    </View>
  ) : (
    <Pressable
      testID={testID}
      accessibilityRole="button"
      accessibilityLabel={spoken}
      onPress={onPress}
      style={styles.row}
    >
      {content}
    </Pressable>
  );
};

const styles = StyleSheet.create({
  group: { gap: 10 },
  groupTitle: { fontFamily: fonts.semibold, fontSize: 15 },
  card: { borderRadius: radius.lg, overflow: 'hidden' },
  rows: { marginBottom: -1 },
  row: {
    minHeight: 56,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
    paddingHorizontal: space[16],
  },
  icon: {
    width: 32,
    height: 32,
    borderRadius: radius.sm,
    alignItems: 'center',
    justifyContent: 'center',
  },
  body: {
    flex: 1,
    alignSelf: 'stretch',
    minHeight: 56,
    flexDirection: 'row',
    alignItems: 'center',
    gap: space[8],
    paddingVertical: space[8],
    borderBottomWidth: 1,
  },
  text: { flex: 1, gap: 2 },
  label: { fontFamily: fonts.medium, fontSize: 17 },
  detail: { fontFamily: fonts.regular, fontSize: 15, lineHeight: 21 },
});
