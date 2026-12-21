import { StyleSheet, View } from "react-native";

import { useAppTheme } from "@/theme/app-theme-context";
import { formatAppThemeLabel, type AppThemePreference } from "@/theme/appearance-types";
import { Moon, Sun, SunMoon } from "./icons";
import { Action } from "./table-ui";
import { ThemedText } from "./themed-text";

const OPTIONS: {
  value: AppThemePreference;
  label: string;
  icon: typeof SunMoon;
}[] = [
  { value: "system", label: "跟隨系統", icon: SunMoon },
  { value: "light", label: "淺色", icon: Sun },
  { value: "dark", label: "深色", icon: Moon },
];

export function AppearancePicker({ compact = false }: { compact?: boolean }) {
  const { preference, colorScheme, setPreference } = useAppTheme();

  return (
    <View style={[styles.wrap, compact && styles.wrapCompact]}>
      <View style={[styles.row, compact && styles.rowCompact]}>
        {OPTIONS.map((option) => (
          <Action
            key={option.value}
            label={option.label}
            icon={option.icon}
            selected={preference === option.value}
            onPress={() => {
              void setPreference(option.value);
            }}
            style={[styles.option, compact && styles.optionCompact]}
          />
        ))}
      </View>
      <ThemedText type="small" themeColor="textSecondary">
        {`目前套用：${formatAppThemeLabel(preference, colorScheme)}`}
      </ThemedText>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { gap: 10 },
  wrapCompact: { gap: 8 },
  row: { flexDirection: "row", alignItems: "stretch", gap: 8 },
  rowCompact: { gap: 6 },
  option: { flex: 1 },
  optionCompact: { minHeight: 44, paddingHorizontal: 8 },
});
