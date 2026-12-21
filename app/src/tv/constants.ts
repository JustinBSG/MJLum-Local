export const NO_WIFI_PROMPT_TITLE = '未連接 Wi-Fi 或熱點';

export const NO_WIFI_PROMPT_MESSAGE =
  '請先連接與電視相同的 Wi-Fi 網絡，或開啟手機熱點並讓電視連接後再試。';

export const IOS_DISCONNECTED_ERROR = {
  title: '電視畫面已中斷',
  suggestion:
    '請在手機「控制中心」中斷 AirPlay 連線，或重新開啟麻雀諗以恢復「現時賽果」畫面。',
} as const;

export const LAN_DISCONNECTED_ERROR = {
  title: '電視連線已中斷',
  suggestion:
    '請檢查手機與電視是否連接同一 Wi-Fi 網絡；如斷線少於 30 分鐘，網絡恢復後將自動重新連線。',
} as const;

export const LAN_OCCUPIED_MESSAGE =
  '已有另一部電視連線中，目前只支援 1 部電視同時顯示。';

export const LAN_PIN_INVALID_MESSAGE =
  '驗證碼不正確，請重新輸入手機顯示的 4 位數驗證碼。';

export const LAN_TOKEN_EXPIRED_MESSAGE =
  '已斷線超過 30 分鐘，請重新輸入手機顯示的 4 位數驗證碼。';

export const LAN_RECONNECT_WINDOW_MS = 30 * 60 * 1000;

export const LATEST_HAND_DURATION_MS = 3000;

export const DICE_OVERLAY_AUTO_HIDE_MS = 6000;

export const DEFAULT_LAN_PORT = 8765;

export const TV_STATUS_TOAST_DURATION_MS = 3000;

export const CONNECT_NOTIFICATION_TITLE = '電視投放已連接';

export const CONNECT_NOTIFICATION_BODY =
  '已成功連接電視顯示「現時賽果」。';

export const RECONNECT_NOTIFICATION_TITLE = '電視投放已重新連接';

export const RECONNECT_NOTIFICATION_BODY =
  '已自動恢復電視連線與畫面更新。';

export const DISCONNECT_NOTIFICATION_TITLE = '電視投放已中斷';

export const DISCONNECT_NOTIFICATION_BODY =
  '與電視的連線已中斷，請檢查電視或網絡狀態。';
