import { Stack } from 'expo-router';

import { usePalette } from '@/theme/app-theme-context';

export default function RulesLayout() {
  const palette = usePalette();
  return (
    <Stack
      screenOptions={{
        headerShown: false,
        gestureEnabled: true,
        fullScreenGestureEnabled: false,
        contentStyle: { backgroundColor: palette.background },
      }}
    />
  );
}
