import { useWindowDimensions } from 'react-native';

const LARGE_TEXT_SCALE = 1.3;

export const useLargeText = () => useWindowDimensions().fontScale >= LARGE_TEXT_SCALE;
