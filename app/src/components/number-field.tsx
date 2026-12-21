import { useRef, useState, type ComponentRef } from "react";
import {
  Modal,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  TextInput,
  View,
  type TextInputProps,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Delete } from "./icons";
import { type AppPalette } from "@/constants/theme";
import { MODAL_SUPPORTED_ORIENTATIONS, useIPadLayout } from "@/hooks/use-ipad-layout";
import { useAppTheme, useThemedStyles } from "@/theme/app-theme-context";
import { GlassSurface } from "./glass-surface";
import { Action } from "./table-ui";
import { ThemedText } from "./themed-text";

export function NumberField(props: TextInputProps) {
  const { palette, isDark } = useAppTheme();
  const s = useThemedStyles(createStyles);
  const numeric =
    props.keyboardType === "number-pad" ||
    props.keyboardType === "decimal-pad" ||
    /分數|金額|倍數|倍率|須付/.test(props.accessibilityLabel ?? "");
  const [open, setOpen] = useState(false);
  const [stored, setStored] = useState(props.defaultValue ?? "");
  const [draft, setDraft] = useState("");
  const inset = useSafeAreaInsets();
  const { height: windowHeight } = useIPadLayout();
  const compact = windowHeight < 800;
  const trigger = useRef<ComponentRef<typeof View>>(null);
  if (!numeric) {
    return (
      <TextInput
        placeholderTextColor={palette.muted}
        keyboardAppearance={isDark ? "dark" : "light"}
        {...props}
        style={[{ color: palette.ink }, props.style]}
      />
    );
  }
  const value = props.value ?? stored;
  const integer = props.keyboardType === "number-pad";
  function key(k: string) {
    setDraft((v) =>
      k === "刪除" ? v.slice(0, -1) : k === "清除" ? "" : v + k,
    );
  }
  const valid = integer
    ? /^\d+$/.test(draft)
    : /^[+-]?(?:\d+|\d+\.\d+|\d+\/[1-9]\d*)$/.test(draft);
  function finish() {
    if (!valid) return;
    setStored(draft);
    props.onChangeText?.(draft);
    setOpen(false);
  }
  return (
    <>
      <Pressable
        ref={trigger}
        accessibilityRole="button"
        accessibilityLanguage="zh-HK"
        disabled={props.editable === false}
        accessibilityLabel={`${props.accessibilityLabel}，${value || "未填"}，按下輸入`}
        onPress={() => {
          setDraft(value);
          setOpen(true);
        }}
        style={[s.field, props.style]}
      >
        <ThemedText
          style={{
            fontSize: 16,
            fontVariant: ["tabular-nums"],
            color: value ? palette.ink : palette.muted,
          }}
        >
          {value || props.placeholder || "輸入數字"}
        </ThemedText>
      </Pressable>
      <Modal
        visible={open}
        transparent
        animationType="none"
        supportedOrientations={MODAL_SUPPORTED_ORIENTATIONS}
        onRequestClose={() => setOpen(false)}
        onDismiss={() => trigger.current?.focus()}
      >
        <View style={s.scrim}>
          <ScrollView
            keyboardShouldPersistTaps="handled"
            contentContainerStyle={{ flexGrow: 1, justifyContent: "flex-end" }}
          >
            <View
              role="dialog"
              accessibilityLabel={props.accessibilityLabel}
              accessibilityViewIsModal
              style={[s.sheet, { paddingBottom: Math.max(24, inset.bottom) }]}
            >
              <View style={s.grabber} />
              <ThemedText type="subtitle">
                {props.accessibilityLabel}
              </ThemedText>
              <TextInput
                accessibilityLabel={props.accessibilityLabel}
                value={draft}
                onChangeText={setDraft}
                showSoftInputOnFocus={false}
                autoFocus={Platform.OS === "web"}
                style={s.display}
              />
              <View style={[s.keys, compact && { gap: 6 }]}>
                {[
                  "1",
                  "2",
                  "3",
                  "4",
                  "5",
                  "6",
                  "7",
                  "8",
                  "9",
                  integer ? "清除" : ".",
                  "0",
                  "刪除",
                  ...(!integer ? ["/", "−", "清除"] : []),
                ].map((k) => (
                  <GlassSurface
                    key={k}
                    isInteractive
                    elevated={false}
                    fallbackStyle={s.keyFallback}
                    style={[s.keyGlass, compact && { minHeight: 46 }]}
                  >
                    <Pressable
                      accessibilityRole="button"
                      accessibilityLabel={k === "/" ? "分數線" : k}
                      onPress={() => key(k === "−" ? "-" : k)}
                      style={({ pressed }) => [
                        s.keyInner,
                        pressed && { opacity: 0.65 },
                      ]}
                    >
                      {k === "刪除" ? (
                        <Delete color={palette.ink} size={24} aria-hidden />
                      ) : (
                        <ThemedText style={{ fontSize: k === "清除" ? 16 : 24 }}>
                          {k}
                        </ThemedText>
                      )}
                    </Pressable>
                  </GlassSurface>
                ))}
              </View>
              <View style={{ flexDirection: "row", alignItems: "stretch", gap: 12 }}>
                <View style={{ flex: 1 }}>
                  <Action label="取消" onPress={() => setOpen(false)} />
                </View>
                <View style={{ flex: 1 }}>
                  <Action
                    label="完成輸入"
                    disabled={!valid}
                    primary
                    onPress={finish}
                  />
                </View>
              </View>
            </View>
          </ScrollView>
        </View>
      </Modal>
    </>
  );
}
const createStyles = (palette: AppPalette, isDark: boolean) =>
  StyleSheet.create({
    field: {
      minHeight: 48,
      justifyContent: "center",
      borderRadius: 12,
      borderCurve: "continuous",
      paddingHorizontal: 14,
      backgroundColor: palette.grouped,
      borderWidth: StyleSheet.hairlineWidth,
      borderColor: palette.inputBorder,
    },
    scrim: {
      flex: 1,
      backgroundColor: palette.scrim,
      justifyContent: "flex-end",
    },
    sheet: {
      width: "100%",
      maxWidth: 600,
      alignSelf: "center",
      paddingHorizontal: 20,
      paddingTop: 12,
      paddingBottom: 24,
      gap: 16,
      borderTopLeftRadius: 30,
      borderTopRightRadius: 30,
      borderCurve: "continuous",
      backgroundColor: palette.modalBg,
      borderWidth: 1,
      borderBottomWidth: 0,
      borderColor: palette.modalBorder,
      boxShadow: isDark
        ? "0 -12px 40px rgba(0, 0, 0, 0.65)"
        : "0 -8px 30px rgba(0, 0, 0, 0.14)",
    },
    grabber: {
      alignSelf: "center",
      width: 36,
      height: 5,
      borderRadius: 999,
      backgroundColor: palette.grabber,
    },
    display: {
      fontSize: 36,
      fontVariant: ["tabular-nums"],
      color: palette.ink,
      minHeight: 64,
      borderBottomWidth: 2,
      borderColor: palette.primary,
      textAlign: "right",
    },
    keys: { flexDirection: "row", flexWrap: "wrap", gap: 8 },
    keyGlass: {
      width: "31%",
      flexGrow: 1,
      minHeight: 54,
      borderRadius: 14,
      borderCurve: "continuous",
      borderWidth: isDark ? StyleSheet.hairlineWidth : 0,
      borderColor: palette.controlBorder,
    },
    keyFallback: {
      backgroundColor: palette.modalCard,
      boxShadow: isDark
        ? "0 1px 0 rgba(0, 0, 0, 0.45)"
        : "0 1px 0 rgba(0, 0, 0, 0.16)",
    },
    keyInner: {
      flex: 1,
      alignItems: "center",
      justifyContent: "center",
    },
  });
