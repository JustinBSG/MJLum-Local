import { View, type ViewProps } from 'react-native';

import { type ThemeColor } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import { useAppTheme } from '@/theme/app-theme-context';

export type ThemedViewProps = ViewProps & {
  lightColor?: string;
  darkColor?: string;
  type?: ThemeColor;
};

export function ThemedView({ style, lightColor, darkColor, type, ...otherProps }: ThemedViewProps) {
  const theme = useTheme();
  const { isDark } = useAppTheme();
  const override = isDark ? darkColor : lightColor;

  return (
    <View
      style={[{ backgroundColor: override ?? theme[type ?? 'background'] }, style]}
      {...otherProps}
    />
  );
}
