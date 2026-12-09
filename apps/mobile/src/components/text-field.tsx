import type { Ref } from 'react';
import {
  StyleSheet,
  Text,
  TextInput,
  type TextInputInstance,
  type TextInputProps,
  View,
} from 'react-native';

import { fonts, radius, space, textScale } from '@/theme/tokens';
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

export const TextField = ({ ref, testID, label, error, ...input }: TextFieldProps) => {
  const colors = useColors();
  const borderColor = error ? colors.error : colors.textSecondary;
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
        style={[
          styles.input,
          { borderColor, color: colors.textPrimary, backgroundColor: colors.surface },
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
  label: { fontFamily: fonts.semibold, fontSize: 15 },
  input: {
    minHeight: 52,
    borderWidth: 1.5,
    borderRadius: radius.md,
    paddingHorizontal: space[16],
    fontFamily: fonts.regular,
    fontSize: 17,
  },
  error: { fontFamily: fonts.medium, fontSize: 15 },
});
