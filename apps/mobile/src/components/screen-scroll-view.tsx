import { type ReactElement, type ReactNode, useEffect, useState } from 'react';
import {
  Keyboard,
  Platform,
  type RefreshControlProps,
  ScrollView,
  type StyleProp,
  type ViewStyle,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { space } from '@/theme/tokens';

const useAndroidKeyboardHeight = () => {
  const [height, setHeight] = useState(0);
  useEffect(() => {
    if (Platform.OS !== 'android') {
      return;
    }
    const shown = Keyboard.addListener('keyboardDidShow', (event) => {
      setHeight(event.endCoordinates.height);
    });
    const hidden = Keyboard.addListener('keyboardDidHide', () => {
      setHeight(0);
    });
    return () => {
      shown.remove();
      hidden.remove();
    };
  }, []);
  return height;
};

type ScreenScrollViewProps = {
  testID?: string;
  style?: StyleProp<ViewStyle>;
  contentContainerStyle?: StyleProp<ViewStyle>;
  refreshControl?: ReactElement<RefreshControlProps>;
  insetBehavior?: 'automatic' | 'never';
  bottomGap?: number;
  children: ReactNode;
};

export const ScreenScrollView = ({
  testID,
  style,
  contentContainerStyle,
  refreshControl,
  insetBehavior = 'automatic',
  bottomGap = space[24],
  children,
}: ScreenScrollViewProps) => {
  const insets = useSafeAreaInsets();
  const keyboardHeight = useAndroidKeyboardHeight();
  const bottomSpace = keyboardHeight > 0 ? keyboardHeight : insets.bottom;
  return (
    <ScrollView
      testID={testID}
      style={style}
      contentContainerStyle={[contentContainerStyle, { paddingBottom: bottomSpace + bottomGap }]}
      refreshControl={refreshControl}
      keyboardShouldPersistTaps="handled"
      contentInsetAdjustmentBehavior={insetBehavior}
      automaticallyAdjustKeyboardInsets
    >
      {children}
    </ScrollView>
  );
};
