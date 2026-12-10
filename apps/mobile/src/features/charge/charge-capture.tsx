import { useContext, useRef, useState } from 'react';
import {
  type LayoutChangeEvent,
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  type TextInputInstance,
  View,
} from 'react-native';
import { SafeAreaInsetsContext } from 'react-native-safe-area-context';

import { AppButton } from '@/components/app-button';
import { AppIcon } from '@/components/app-icon';
import { TappySymbol } from '@/components/tappy-symbol';
import { type AmountKey, amountButtonLabel, pressAmountKey } from '@/domain/amount-keypad';
import { brandSurface, fonts, space, textScale } from '@/theme/tokens';
import { useColors } from '@/theme/use-colors';

const keyRows: AmountKey[][] = [
  ['1', '2', '3'],
  ['4', '5', '6'],
  ['7', '8', '9'],
  ['.', '0', 'delete'],
];

const keyNames: Record<AmountKey, string> = {
  '0': '0',
  '1': '1',
  '2': '2',
  '3': '3',
  '4': '4',
  '5': '5',
  '6': '6',
  '7': '7',
  '8': '8',
  '9': '9',
  '.': 'dot',
  delete: 'delete',
};

const keyLabels: Partial<Record<AmountKey, string>> = { '.': 'Punto decimal', delete: 'Borrar' };

const PEN_STATUS_BAR = 50;
const DEVICE_STATUS_BAR = 62;
const PEN_DECO_TOP = 190;
const CARET_SPACE = 6;
const AMOUNT_FONT_SIZE = 80;
const AMOUNT_MIN_FONT_SIZE = 44;
const AMOUNT_FULL_SIZE_LENGTH = 5;

const amountFontSize = (amount: string): number =>
  Math.max(
    AMOUNT_MIN_FONT_SIZE,
    AMOUNT_FONT_SIZE - Math.max(0, amount.length - AMOUNT_FULL_SIZE_LENGTH) * 8,
  );

const KeypadKey = ({ value, onPress }: { value: AmountKey; onPress: (key: AmountKey) => void }) => {
  const colors = useColors();
  const press = () => onPress(value);
  const digit = /^\d$/.test(value);
  const label = keyLabels[value] ?? value;
  return (
    <Pressable
      testID={`charge-key-${keyNames[value]}`}
      accessibilityRole="button"
      accessibilityLabel={label}
      onPress={press}
      style={[styles.key, digit && { backgroundColor: colors.surface }]}
    >
      {value === 'delete' ? (
        <AppIcon name="delete" size={26} color={colors.textPrimary} />
      ) : (
        <Text
          maxFontSizeMultiplier={textScale.compact}
          style={[styles.keyText, { color: colors.textPrimary }]}
        >
          {value}
        </Text>
      )}
    </Pressable>
  );
};

const BandNotice = ({ testID, children }: { testID: string; children: string }) => (
  <View testID={testID} accessible accessibilityRole="alert" style={styles.notice}>
    <AppIcon name="triangle-alert" size={18} color={brandSurface.text} />
    <Text maxFontSizeMultiplier={textScale.body} style={styles.noticeText}>
      {children}
    </Text>
  </View>
);

type ChargeCaptureProps = {
  amount: string;
  concept: string;
  amountError?: string;
  conceptError?: string;
  notice?: string;
  onAmountChange: (value: string) => void;
  onConceptChange: (value: string) => void;
  onReview: () => void;
  onClose: () => void;
};

export const ChargeCapture = ({
  amount,
  concept,
  amountError,
  conceptError,
  notice,
  onAmountChange,
  onConceptChange,
  onReview,
  onClose,
}: ChargeCaptureProps) => {
  const colors = useColors();
  const insets = useContext(SafeAreaInsetsContext);
  const top = Math.max(insets?.top ?? 0, DEVICE_STATUS_BAR) - (DEVICE_STATUS_BAR - PEN_STATUS_BAR);
  const bottom = insets?.bottom ?? 0;
  const [amountWidth, setAmountWidth] = useState(0);
  const measureAmount = (event: LayoutChangeEvent) =>
    setAmountWidth(event.nativeEvent.layout.width);
  const fontSize = amountFontSize(amount);
  const conceptInput = useRef<TextInputInstance>(null);
  const canReview = amount.trim() !== '';
  const focusConcept = () => conceptInput.current?.focus();
  const reviewFromKeyboard = () => {
    if (canReview) {
      onReview();
    }
  };
  const pressKey = (key: AmountKey) => onAmountChange(pressAmountKey(amount, key));
  return (
    <View testID="new-charge-capture" style={styles.screen}>
      <View style={[styles.header, { paddingTop: top }]}>
        <View style={[styles.deco, { top: PEN_DECO_TOP - PEN_STATUS_BAR + top }]}>
          <TappySymbol size={260} color={brandSurface.text} />
        </View>
        <View style={styles.nav}>
          <Pressable
            testID="charge-close"
            accessibilityRole="button"
            accessibilityLabel="Cerrar"
            onPress={onClose}
            style={styles.close}
          >
            <AppIcon name="x" size={22} color={brandSurface.text} />
          </Pressable>
          <Text
            testID="charge-capture-title"
            accessibilityRole="header"
            maxFontSizeMultiplier={textScale.compact}
            style={styles.title}
          >
            Nuevo cobro
          </Text>
          <View style={styles.navSpacer} />
        </View>
        <View style={styles.amountArea}>
          {notice === undefined ? null : <BandNotice testID="charge-rejected">{notice}</BandNotice>}
          <Text maxFontSizeMultiplier={textScale.body} style={styles.prompt}>
            ¿Cuánto vas a cobrar?
          </Text>
          <View style={styles.amountRow}>
            <Text maxFontSizeMultiplier={textScale.compact} style={styles.sign}>
              $
            </Text>
            <Text
              accessibilityElementsHidden
              importantForAccessibility="no-hide-descendants"
              maxFontSizeMultiplier={1}
              onLayout={measureAmount}
              style={[styles.amount, styles.measure, { fontSize }]}
            >
              {amount === '' ? '0' : amount}
            </Text>
            <TextInput
              testID="charge-amount"
              accessibilityLabel="Monto en pesos"
              accessibilityHint={amountError}
              value={amount}
              onChangeText={onAmountChange}
              placeholder="0"
              placeholderTextColor={brandSurface.idle}
              showSoftInputOnFocus={false}
              autoFocus
              keyboardType="decimal-pad"
              returnKeyType="next"
              submitBehavior="submit"
              onSubmitEditing={focusConcept}
              selectionColor={brandSurface.accent}
              cursorColor={brandSurface.accent}
              maxFontSizeMultiplier={1}
              style={[styles.amount, { fontSize, width: amountWidth + CARET_SPACE }]}
            />
          </View>
          <Text maxFontSizeMultiplier={textScale.body} style={styles.currency}>
            pesos mexicanos
          </Text>
          {amountError === undefined ? null : (
            <BandNotice testID="charge-amount-error">{amountError}</BandNotice>
          )}
          <View style={styles.chip}>
            <AppIcon name="tag" size={18} color={brandSurface.text} />
            <TextInput
              ref={conceptInput}
              testID="charge-concept"
              accessibilityLabel="Concepto (opcional)"
              accessibilityHint={conceptError}
              value={concept}
              onChangeText={onConceptChange}
              placeholder="Agregar concepto"
              placeholderTextColor={brandSurface.text}
              autoCapitalize="sentences"
              autoCorrect={false}
              returnKeyType="done"
              onSubmitEditing={reviewFromKeyboard}
              selectionColor={brandSurface.accent}
              maxFontSizeMultiplier={textScale.compact}
              style={styles.conceptInput}
            />
            <AppIcon name="pencil" size={15} color={brandSurface.muted} />
          </View>
          {conceptError === undefined ? null : (
            <BandNotice testID="charge-concept-error">{conceptError}</BandNotice>
          )}
        </View>
      </View>
      <View testID="charge-keypad" style={[styles.sheet, { backgroundColor: colors.keypad }]}>
        <View style={styles.action}>
          <AppButton
            testID="charge-review"
            label={amountButtonLabel(amount)}
            onPress={onReview}
            disabled={!canReview}
          />
        </View>
        <View style={[styles.keypad, { paddingBottom: Math.max(bottom, space[8]) }]}>
          {keyRows.map((row) => (
            <View key={row.join('')} style={styles.keyRow}>
              {row.map((key) => (
                <KeypadKey key={key} value={key} onPress={pressKey} />
              ))}
            </View>
          ))}
        </View>
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: brandSurface.background },
  header: { flex: 1, overflow: 'hidden' },
  deco: { position: 'absolute', left: 232, opacity: 0.1 },
  nav: {
    height: 52,
    paddingHorizontal: space[16],
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  close: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: brandSurface.fill,
    alignItems: 'center',
    justifyContent: 'center',
  },
  title: { fontFamily: fonts.semibold, fontSize: 18, color: brandSurface.text },
  navSpacer: { width: 44, height: 44 },
  amountArea: {
    flex: 1,
    gap: 14,
    paddingHorizontal: space[24],
    paddingBottom: space[24],
    alignItems: 'center',
    justifyContent: 'center',
  },
  prompt: { fontFamily: fonts.medium, fontSize: 17, color: brandSurface.muted },
  amountRow: { flexDirection: 'row', alignItems: 'flex-start', gap: space[4] },
  sign: {
    fontFamily: fonts.semibold,
    fontSize: 38,
    lineHeight: 61,
    color: brandSurface.accent,
  },
  measure: { position: 'absolute', opacity: 0 },
  amount: {
    padding: 0,
    fontFamily: fonts.bold,
    letterSpacing: -3,
    color: brandSurface.text,
  },
  currency: { fontFamily: fonts.medium, fontSize: 16, color: brandSurface.muted },
  chip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: space[8],
    paddingVertical: space[12],
    paddingHorizontal: 18,
    borderRadius: 999,
    backgroundColor: brandSurface.fill,
    maxWidth: '100%',
  },
  conceptInput: {
    flexShrink: 1,
    minWidth: 40,
    padding: 0,
    fontFamily: fonts.semibold,
    fontSize: 17,
    color: brandSurface.text,
  },
  notice: { flexDirection: 'row', alignItems: 'center', gap: space[8] },
  noticeText: {
    flexShrink: 1,
    fontFamily: fonts.medium,
    fontSize: 15,
    color: brandSurface.text,
  },
  sheet: { borderTopLeftRadius: 24, borderTopRightRadius: 24 },
  action: { paddingTop: space[16], paddingHorizontal: space[16], paddingBottom: space[8] },
  keypad: { gap: space[8], paddingTop: space[8], paddingHorizontal: space[8] },
  keyRow: { flexDirection: 'row', gap: space[8] },
  key: {
    flex: 1,
    height: 56,
    borderRadius: space[8],
    alignItems: 'center',
    justifyContent: 'center',
  },
  keyText: { fontFamily: fonts.medium, fontSize: 28 },
});
