import { type Ref, useState } from 'react';
import {
  StyleSheet,
  Text,
  TextInput,
  type TextInputInstance,
  type TextInputProps,
  View,
} from 'react-native';

import { type ColorTokens, fonts, radius, space, textScale } from '@/theme/tokens';
import { useColors } from '@/theme/use-colors';

type TextFieldProps = Pick<
  TextInputProps,
  | 'value'
  | 'onChangeText'
  | 'secureTextEntry'
  | 'keyboardType'
  | 'autoComplete'
  | 'textContentType'
  | 'autoCapitalize'
  | 'returnKeyType'
  | 'onSubmitEditing'
  | 'editable'
  | 'submitBehavior'
> & {
  ref?: Ref<TextInputInstance>;
  testID: string;
  label: string;
  error?: string;
};

const outlineFor = (colors: ColorTokens, focused: boolean, error: string | undefined) => {
  if (error) {
    return { borderColor: colors.error, borderWidth: 2 };
  }
  if (focused) {
    return { borderColor: colors.brand, borderWidth: 2 };
  }
  return { borderColor: colors.border, borderWidth: 1 };
};

export const TextField = ({ ref, testID, label, error, ...input }: TextFieldProps) => {
  const colors = useColors();
  const [focused, setFocused] = useState(false);
  const focus = () => setFocused(true);
  const blur = () => setFocused(false);
  const outline = outlineFor(colors, focused, error);
  return (
    <View style={styles.field}>
      <Text
        maxFontSizeMultiplier={textScale.body}
        style={[styles.label, { color: colors.textPrimary }]}
      >
        {label}
      </Text>
      <TextInput
        ref={ref}
        testID={testID}
        accessibilityLabel={label}
        accessibilityHint={error}
        autoCorrect={false}
        maxFontSizeMultiplier={textScale.body}
        placeholderTextColor={colors.textSecondary}
        onFocus={focus}
        onBlur={blur}
        style={[
          styles.input,
          outline,
          { color: colors.textPrimary, backgroundColor: colors.surface },
        ]}
        {...input}
      />
      {error ? (
        <Text
          testID={`${testID}-error`}
          maxFontSizeMultiplier={textScale.body}
          style={[styles.error, { color: colors.error }]}
        >
          {error}
        </Text>
      ) : null}
    </View>
  );
};

const styles = StyleSheet.create({
  field: { gap: space[8] },
  label: { fontFamily: fonts.semibold, fontSize: 16 },
  input: {
    minHeight: 56,
    borderRadius: radius.md,
    paddingHorizontal: space[16],
    fontFamily: fonts.regular,
    fontSize: 17,
  },
  error: { fontFamily: fonts.medium, fontSize: 15 },
});
