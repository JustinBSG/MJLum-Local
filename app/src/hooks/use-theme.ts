import { useAppTheme } from "@/theme/app-theme-context";

export function useTheme() {
  return useAppTheme().colors;
}
