import { Platform } from 'react-native';
import {
  AndroidImportance,
  getPermissionsAsync,
  requestPermissionsAsync,
  scheduleNotificationAsync,
  setNotificationChannelAsync,
  setNotificationHandler,
} from 'expo-notifications';

import {
  DISCONNECT_NOTIFICATION_BODY,
  DISCONNECT_NOTIFICATION_TITLE,
} from './constants.ts';

const CHANNEL_ID = 'tv-disconnect';

try {
  if (Platform.OS !== 'web') {
    setNotificationHandler({
      handleNotification: async () => ({
        shouldPlaySound: false,
        shouldSetBadge: false,
        shouldShowBanner: true,
        shouldShowList: true,
      }),
    });
  }
} catch {
  // Ignore when notifications runtime is unavailable (e.g. unsupported preview environment).
}

export async function ensureDisconnectNotificationChannel(): Promise<void> {
  if (Platform.OS !== 'android') return;
  try {
    await setNotificationChannelAsync(CHANNEL_ID, {
      name: '電視投放狀態',
      importance: AndroidImportance.HIGH,
      vibrationPattern: [0, 180],
    });
  } catch {
    // Ignore safely in Expo Go / environments without channel support.
  }
}

export async function requestTvNotificationPermission(): Promise<boolean> {
  if (Platform.OS === 'web') return false;
  try {
    await ensureDisconnectNotificationChannel();
    const existing = await getPermissionsAsync();
    if (existing.granted) return true;
    const requested = await requestPermissionsAsync();
    return requested.granted;
  } catch {
    return false;
  }
}

export async function sendTvDisconnectedNotification(reason?: string): Promise<void> {
  if (Platform.OS === 'web') return;
  try {
    await ensureDisconnectNotificationChannel();
    const body = reason ? `${DISCONNECT_NOTIFICATION_BODY}（${reason}）` : DISCONNECT_NOTIFICATION_BODY;
    await scheduleNotificationAsync({
      content: {
        title: DISCONNECT_NOTIFICATION_TITLE,
        body,
        ...(Platform.OS === 'android' ? { channelId: CHANNEL_ID } : {}),
      },
      trigger: null,
    });
  } catch {
    // Ignore safely if permissions were denied or running in unsupported runtime.
  }
}
