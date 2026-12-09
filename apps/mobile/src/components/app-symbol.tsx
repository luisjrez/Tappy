import { SymbolView, type SymbolViewProps } from 'expo-symbols';
import { type ColorValue, Platform, useWindowDimensions } from 'react-native';

type AppSymbolProps = {
  testID?: string;
  name: SymbolViewProps['name'];
  size: number;
  tintColor: ColorValue;
};

export const AppSymbol = ({ testID, name, size, tintColor }: AppSymbolProps) => {
  const { fontScale } = useWindowDimensions();
  const glyphSize = Platform.OS === 'android' ? size / fontScale : size;
  return (
    <SymbolView
      testID={testID}
      name={name}
      size={glyphSize}
      tintColor={tintColor}
      importantForAccessibility="no-hide-descendants"
      accessibilityElementsHidden
      style={{ width: size, height: size }}
    />
  );
};
