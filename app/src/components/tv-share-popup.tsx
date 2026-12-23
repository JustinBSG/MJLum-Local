import { useState } from "react";
import {
  Alert,
  Platform,
  ScrollView,
  StyleSheet,
  TextInput,
  View,
} from "react-native";

import { type AppPalette } from "@/constants/theme";
import { APP_LOCALE } from "@/locale";
import { useAppTheme, useThemedStyles } from "@/theme/app-theme-context";
import { useTvDisplay } from "@/tv/tv-display-context";
import { GlassSurface } from "./glass-surface";
import { Clock, Link2, Monitor, Music, Smartphone, Tv, Unlink, Wifi } from "./icons";
import { Action } from "./table-ui";
import { ThemedText } from "./themed-text";
import { TvScenePreview } from "./tv-scene";

export function TvSharePopup({ onClose }: { onClose: () => void }) {
  const { palette, isDark } = useAppTheme();
  const styles = useThemedStyles(createStyles);
  const tv = useTvDisplay();
  const [clientIdInput, setClientIdInput] = useState(tv.settings.spotifyClientId);
  const [previewOpen, setPreviewOpen] = useState(true);
  const [startingLan, setStartingLan] = useState(false);

  const isIos = Platform.OS === "ios";
  const isAndroid = Platform.OS === "android";

  const statusText = tv.lanClientConnected
    ? "已有 1 部電視連線中"
    : tv.connectionMode === "lan" && tv.lanPin
      ? "等待電視輸入驗證碼"
      : tv.connected
        ? tv.connectionMode === "airplay"
          ? "AirPlay 投放中"
          : "無線顯示投放中"
        : "尚未連接電視";

  async function handleStartLan() {
    setStartingLan(true);
    try {
      const res = await tv.startLanSharing();
      if (!res.ok) {
        Alert.alert(res.title ?? "無法啟動", res.message ?? "請檢查網絡設定。");
      }
    } finally {
      setStartingLan(false);
    }
  }

  return (
    <ScrollView
      style={styles.scroll}
      contentContainerStyle={styles.container}
      keyboardShouldPersistTaps="handled"
    >
      <View style={styles.header}>
        <View style={styles.headerTitleRow}>
          <Tv size={22} color={palette.primary} aria-hidden />
          <ThemedText type="subtitle" accessibilityLanguage={APP_LOCALE}>
            電視投放
          </ThemedText>
        </View>
        <GlassSurface
          elevated={false}
          tintColor={
            tv.connected || tv.lanClientConnected
              ? palette.positiveTint
              : undefined
          }
          style={[
            styles.statusPill,
            {
              borderColor:
                tv.connected || tv.lanClientConnected
                  ? palette.positiveBorder
                  : palette.glassBorder,
            },
          ]}
        >
          <ThemedText
            type="smallBold"
            style={{
              color:
                tv.connected || tv.lanClientConnected
                  ? palette.positive
                  : palette.muted,
            }}
          >
            {statusText}
          </ThemedText>
        </GlassSurface>
      </View>

      <ThemedText type="small" themeColor="textSecondary">
        電視只顯示「現時賽果」、Spotify 現正播放（只供顯示）及手機狀態列資訊，不會顯示手機通知。
      </ThemedText>

      {/* OS-Specific Wireless Connection Controls */}
      <View style={styles.card}>
        <View style={styles.sectionTitleRow}>
          <Monitor size={18} color={palette.primary} aria-hidden />
          <ThemedText style={styles.cardTitle}>
            {isIos
              ? "iPhone / iPad 無線投放方式"
              : isAndroid
                ? "Android 無線投放方式"
                : "電視投放（預覽模式）"}
          </ThemedText>
        </View>

        {isIos ? (
          <View style={styles.sectionBody}>
            {tv.nativeSupported ? (
              <>
                <View style={styles.stepsBox}>
                  <ThemedText style={styles.stepTitle}>
                    方式一：電視／Mac 瀏覽器（區域網絡，建議）
                  </ThemedText>
                  <ThemedText type="small" themeColor="textSecondary">
                    可於電視或 Mac 瀏覽器開啟網址顯示「現時賽果」；切換至其他 App 或鎖機時，畫面會保持最後狀態，不會鏡像手機，返回麻雀諗即自動恢復更新。
                  </ThemedText>
                  <Action
                    label="開啟電視瀏覽器投放（區域網絡）"
                    icon={Wifi}
                    primary={tv.lanPin === null}
                    disabled={startingLan || tv.lanPin !== null}
                    onPress={() => {
                      void handleStartLan();
                    }}
                  />
                </View>

                {tv.lanError ? (
                  <View style={styles.errorBox}>
                    <ThemedText type="small" style={{ color: palette.negative }}>
                      {tv.lanError}
                    </ThemedText>
                  </View>
                ) : null}

                {tv.lanPin ? (
                  <View style={styles.lanInfoBox}>
                    <ThemedText type="small" themeColor="textSecondary">
                      請在電視或 Mac 瀏覽器開啟以下網址，並輸入 4 位數驗證碼（僅限 1 部裝置同時連線）：
                    </ThemedText>
                    <ThemedText selectable style={styles.lanUrl}>
                      {tv.lanUrl ?? "讀取 IP 中…"}
                    </ThemedText>
                    <View style={styles.pinBox}>
                      <ThemedText type="small" themeColor="textSecondary">
                        驗證碼
                      </ThemedText>
                      <ThemedText selectable style={styles.pinDigits}>{tv.lanPin}</ThemedText>
                    </View>
                    <Action
                      label="停止區域網絡投放"
                      destructive
                      onPress={() => {
                        void tv.stopLanSharing();
                      }}
                    />
                  </View>
                ) : null}

                <View style={styles.stepsBox}>
                  <ThemedText style={styles.stepTitle}>
                    方式二：AirPlay（螢幕鏡像輸出）
                  </ThemedText>
                  <ThemedText type="small" themeColor="textSecondary">
                    1. 確保 iPhone 與電視或 Mac 連接同一個 Wi-Fi（若使用 Mac，請先於「系統設定 → 一般 → AirDrop 與接力」開啟 AirPlay 接收器）。
                  </ThemedText>
                  <ThemedText type="small" themeColor="textSecondary">
                    2. 從 iPhone 右上角向下拉開「控制中心」，點擊「螢幕鏡像輸出」並選擇你的電視或 Mac。
                  </ThemedText>
                  <ThemedText type="small" themeColor="textSecondary">
                    註：AirPlay 只在麻雀諗保持前景時顯示獨立畫面；切換至其他 App 時，iOS 會鏡像該 App 畫面。
                  </ThemedText>
                </View>
              </>
            ) : (
              <View style={styles.hintBox}>
                <ThemedText type="small" themeColor="textSecondary">
                  目前為 Expo Go 環境，未載入 AirPlay 及區域網絡原生模組。請使用 Development Build 在實體 iPhone 上啟動電視投放。
                </ThemedText>
              </View>
            )}
            {tv.connected && tv.connectionMode === "airplay" && tv.errorOverlayActive ? (
              <Action
                label="恢復顯示「現時賽果」"
                primary
                onPress={() => {
                  void tv.resumeTvSharing();
                }}
              />
            ) : (
              <Action
                label="停止顯示（黑屏保護）"
                destructive
                disabled={!(tv.connected && tv.connectionMode === "airplay")}
                onPress={() => {
                  void tv.stopTvSharing();
                }}
              />
            )}
            <ThemedText type="small" themeColor="textSecondary">
              AirPlay 停止時會保持黑屏錯誤提示以免鏡像手機畫面，請於控制中心中斷「螢幕鏡像輸出」。
            </ThemedText>
          </View>
        ) : null}

        {isAndroid ? (
          <View style={styles.sectionBody}>
            <View style={styles.row}>
              <Action
                label="無線顯示（Miracast）"
                icon={Monitor}
                onPress={() => {
                  void tv.openMiracastPicker();
                }}
                style={styles.half}
              />
              <Action
                label="電視瀏覽器（區域網絡）"
                icon={Wifi}
                primary={tv.connectionMode !== "lan"}
                disabled={startingLan}
                onPress={() => {
                  void handleStartLan();
                }}
                style={styles.half}
              />
            </View>

            {tv.lanError ? (
              <View style={styles.errorBox}>
                <ThemedText type="small" style={{ color: palette.negative }}>
                  {tv.lanError}
                </ThemedText>
              </View>
            ) : null}

            {tv.connectionMode === "lan" && tv.lanPin ? (
              <View style={styles.lanInfoBox}>
                <ThemedText type="small" themeColor="textSecondary">
                  請在電視瀏覽器開啟以下網址，並輸入 4 位數驗證碼（僅限 1 部電視同時連線）：
                </ThemedText>
                <ThemedText selectable style={styles.lanUrl}>
                  {tv.lanUrl ?? "讀取 IP 中…"}
                </ThemedText>
                <View style={styles.pinBox}>
                  <ThemedText type="small" themeColor="textSecondary">
                    驗證碼
                  </ThemedText>
                  <ThemedText selectable style={styles.pinDigits}>{tv.lanPin}</ThemedText>
                </View>
                <Action
                  label="停止投放"
                  destructive
                  onPress={() => {
                    void tv.stopLanSharing();
                  }}
                />
              </View>
            ) : null}
          </View>
        ) : null}

        {!isIos && !isAndroid ? (
          <View style={styles.hintBox}>
            <ThemedText type="small" themeColor="textSecondary">
              網頁預覽不支援原生 AirPlay、Miracast 或區域網絡伺服器，以下可預覽 16:9 電視畫面與設定。
            </ThemedText>
          </View>
        ) : null}
      </View>

      {/* Spotify Now-Playing */}
      <View style={styles.card}>
        <View style={styles.sectionTitleRow}>
          <Music size={18} color="#1DB954" aria-hidden />
          <ThemedText style={styles.cardTitle}>Spotify 現正播放（只供顯示）</ThemedText>
        </View>
        <ThemedText type="small" themeColor="textSecondary">
          {tv.spotifyConnected
            ? "已連接 Spotify。電視只顯示唱片封面、歌名、歌手、實時進度與播放／暫停狀態圖示。"
            : "選擇性登入 Spotify 以在電視顯示現正播放資訊；播放控制保留於手機。"}
        </ThemedText>

        {!tv.spotifyConnected ? (
          <TextInput
            value={clientIdInput}
            onChangeText={setClientIdInput}
            placeholder="Spotify Client ID（如未透過環境變數設定）"
            placeholderTextColor={palette.muted}
            keyboardAppearance={isDark ? "dark" : "light"}
            autoCapitalize="none"
            autoCorrect={false}
            style={styles.input}
          />
        ) : null}

        {tv.spotifyError ? (
          <ThemedText type="small" style={{ color: palette.negative }}>
            {tv.spotifyError}
          </ThemedText>
        ) : null}

        <View style={styles.row}>
          {!tv.spotifyConnected ? (
            <Action
              label={tv.spotifyBusy ? "連接中…" : "連接 Spotify"}
              icon={Link2}
              primary
              disabled={tv.spotifyBusy}
              onPress={() => {
                void tv.connectSpotify(clientIdInput);
              }}
              style={styles.half}
            />
          ) : (
            <Action
              label="中斷連接 Spotify"
              icon={Unlink}
              destructive
              disabled={tv.spotifyBusy}
              onPress={() => {
                void tv.disconnectSpotify();
              }}
              style={styles.half}
            />
          )}
        </View>
      </View>

      {/* TV Status Bar & Theme Settings */}
      <View style={styles.card}>
        <View style={styles.sectionTitleRow}>
          <Clock size={18} color={palette.primary} aria-hidden />
          <ThemedText style={styles.cardTitle}>電視顯示設定</ThemedText>
        </View>

        <ThemedText type="small" themeColor="textSecondary">
          時間格式（狀態列）
        </ThemedText>
        <View style={styles.row}>
          <Action
            label="24 小時制"
            selected={tv.settings.timeFormat === "24h"}
            onPress={() => {
              void tv.setTimeFormat("24h");
            }}
            style={styles.half}
          />
          <Action
            label="12 小時制"
            selected={tv.settings.timeFormat === "12h"}
            onPress={() => {
              void tv.setTimeFormat("12h");
            }}
            style={styles.half}
          />
        </View>

        <ThemedText type="small" themeColor="textSecondary">
          電視主題
        </ThemedText>
        <View style={styles.row}>
          <Action
            label="深色主題"
            selected={tv.settings.tvTheme === "dark"}
            onPress={() => {
              void tv.setTvTheme("dark");
            }}
            style={styles.half}
          />
          <Action
            label="淺色主題"
            selected={tv.settings.tvTheme === "light"}
            onPress={() => {
              void tv.setTvTheme("light");
            }}
            style={styles.half}
          />
        </View>
      </View>

      {/* Live 16:9 Preview */}
      <View style={styles.card}>
        <View style={styles.previewHeader}>
          <View style={styles.sectionTitleRow}>
            <Smartphone size={18} color={palette.primary} aria-hidden />
            <ThemedText style={styles.cardTitle}>電視畫面預覽（16:9）</ThemedText>
          </View>
          <Action
            label={previewOpen ? "隱藏預覽" : "顯示預覽"}
            onPress={() => setPreviewOpen((prev) => !prev)}
            style={styles.previewToggle}
          />
        </View>
        {previewOpen ? <TvScenePreview payload={tv.payload} /> : null}
      </View>

      <Action label="關閉" onPress={onClose} />
    </ScrollView>
  );
}

const createStyles = (palette: AppPalette, isDark: boolean) =>
  StyleSheet.create({
    scroll: { maxHeight: 620 },
    container: { gap: 14, paddingBottom: 4 },
    header: {
      flexDirection: "row",
      alignItems: "center",
      justifyContent: "space-between",
      gap: 10,
    },
    headerTitleRow: { flexDirection: "row", alignItems: "center", gap: 8 },
    statusPill: {
      paddingHorizontal: 10,
      paddingVertical: 4,
      borderRadius: 999,
      borderWidth: StyleSheet.hairlineWidth,
    },
    card: {
      backgroundColor: palette.modalCard,
      borderRadius: 18,
      borderCurve: "continuous",
      borderWidth: isDark ? 1 : StyleSheet.hairlineWidth,
      borderColor: palette.modalCardBorder,
      padding: 14,
      gap: 10,
    },
    sectionTitleRow: { flexDirection: "row", alignItems: "center", gap: 6 },
    cardTitle: { fontSize: 15, fontWeight: "700", color: palette.ink },
    sectionBody: { gap: 10 },
    row: { flexDirection: "row", alignItems: "stretch", gap: 10 },
    half: { flex: 1 },
    stepsBox: {
      gap: 6,
      padding: 12,
      borderRadius: 14,
      borderCurve: "continuous",
      backgroundColor: palette.modalGrouped,
      borderWidth: StyleSheet.hairlineWidth,
      borderColor: palette.inputBorder,
    },
    stepTitle: {
      fontSize: 14,
      fontWeight: "700",
      color: palette.ink,
      marginBottom: 2,
    },
    hintBox: {
      padding: 12,
      borderRadius: 12,
      borderCurve: "continuous",
      backgroundColor: palette.modalGrouped,
      borderWidth: StyleSheet.hairlineWidth,
      borderColor: palette.inputBorder,
    },
    errorBox: {
      padding: 10,
      borderRadius: 12,
      borderCurve: "continuous",
      backgroundColor: palette.negativeTint,
      borderWidth: StyleSheet.hairlineWidth,
      borderColor: palette.negativeBorder,
    },
    lanInfoBox: {
      gap: 8,
      padding: 12,
      borderRadius: 14,
      borderCurve: "continuous",
      backgroundColor: palette.modalGrouped,
      borderWidth: StyleSheet.hairlineWidth,
      borderColor: palette.inputBorder,
    },
    lanUrl: {
      fontSize: 18,
      lineHeight: 24,
      fontWeight: "700",
      color: palette.primary,
      fontVariant: ["tabular-nums"],
    },
    pinBox: {
      flexDirection: "row",
      alignItems: "center",
      justifyContent: "space-between",
      gap: 12,
      minHeight: 56,
      backgroundColor: palette.selected,
      borderWidth: StyleSheet.hairlineWidth,
      borderColor: palette.selectedBorder,
      paddingHorizontal: 14,
      paddingVertical: 12,
      borderRadius: 12,
      borderCurve: "continuous",
    },
    pinDigits: {
      fontSize: 28,
      lineHeight: 36,
      includeFontPadding: false,
      fontWeight: "800",
      letterSpacing: 6,
      color: palette.primary,
      fontVariant: ["tabular-nums"],
    },
    input: {
      backgroundColor: palette.modalGrouped,
      borderRadius: 12,
      borderCurve: "continuous",
      paddingHorizontal: 12,
      paddingVertical: 10,
      fontSize: 14,
      color: palette.ink,
      borderWidth: StyleSheet.hairlineWidth,
      borderColor: palette.inputBorder,
    },
    previewHeader: {
      flexDirection: "row",
      alignItems: "center",
      justifyContent: "space-between",
      gap: 8,
    },
    previewToggle: { minHeight: 36, paddingHorizontal: 10 },
  });
