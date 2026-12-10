import Svg, { Path } from 'react-native-svg';

type TappySymbolProps = { testID?: string; size: number; color: string };

export const TappySymbol = ({ testID, size, color }: TappySymbolProps) => (
  <Svg
    testID={testID}
    width={size}
    height={size}
    viewBox="0 0 40 40"
    importantForAccessibility="no-hide-descendants"
    accessibilityElementsHidden
  >
    <Path d="M15 10 A15 15 0 0 0 15 40 Z" fill={color} />
    <Path d="M20 0 A18 18 0 0 1 20 36 Z" fill={color} />
  </Svg>
);
