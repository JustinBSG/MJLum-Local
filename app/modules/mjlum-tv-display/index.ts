import {
  requireNativeView,
  requireOptionalNativeModule,
  type NativeModule,
} from 'expo';
import type { ComponentType } from 'react';
import type { StyleProp, ViewStyle } from 'react-native';

export type DisplayStateEvent = {
  connected: boolean;
  mode: 'idle' | 'airplay' | 'miracast' | 'lan';
};

export type DisconnectEvent = {
  mode: 'airplay' | 'miracast' | 'lan';
  reason: string;
};

export type LanStateEvent = {
  running: boolean;
  clientConnected: boolean;
  pin: string;
  port: number;
};

export type StartLanServerResult = {
  started: boolean;
  pin?: string;
  port?: number;
  ip?: string;
  reason?: string;
};

export type DisplayStatusResult = {
  connected: boolean;
  mode: 'idle' | 'airplay' | 'miracast' | 'lan';
  lanRunning?: boolean;
  lanClientConnected?: boolean;
  pin?: string;
  port?: number;
  ip?: string;
};

export type OpenAuthSessionResult = {
  type: 'success' | 'cancel';
  url?: string;
  error?: string;
};

export type BatteryInfoResult = {
  level: number;
  state: number;
  isCharging: boolean;
  lowPowerMode: boolean;
};

export type MjlumAirPlayPickerProps = {
  tintColor?: string;
  activeTintColor?: string;
  style?: StyleProp<ViewStyle>;
};

type MjlumTvDisplayEvents = {
  onDisplayStateChange: (event: DisplayStateEvent) => void;
  onDisconnect: (event: DisconnectEvent) => void;
  onLanStateChange: (event: LanStateEvent) => void;
  onBatteryChange: (event: BatteryInfoResult) => void;
};

declare class MjlumTvDisplayNative extends NativeModule<MjlumTvDisplayEvents> {
  isSupported(): boolean;
  getWifiRssi?(): number | null;
  getBatteryInfo?(): Promise<BatteryInfoResult>;
  getDisplayStatus(): DisplayStatusResult;
  setHtmlTemplate(html: string): Promise<void>;
  updatePayload(json: string): Promise<void>;
  showErrorFallback(title: string, suggestion: string): Promise<void>;
  openWirelessDisplayPicker(): Promise<boolean>;
  startLanServer(
    port: number,
    html: string,
    initialPayloadJson: string,
  ): Promise<StartLanServerResult>;
  stopLanServer(): Promise<void>;
  updateArtwork(dataUriOrBase64: string | null, contentType: string | null): Promise<void>;
  openAuthSession?(authUrl: string, redirectUrl: string): Promise<OpenAuthSessionResult>;
}

const nativeModule = requireOptionalNativeModule<MjlumTvDisplayNative>('MjlumTvDisplay');

let nativeAirPlayPicker: ComponentType<MjlumAirPlayPickerProps> | null = null;
if (nativeModule) {
  try {
    nativeAirPlayPicker = requireNativeView<MjlumAirPlayPickerProps>(
      'MjlumTvDisplay',
      'MjlumAirPlayPickerView',
    );
  } catch {
    nativeAirPlayPicker = null;
  }
}

export function isNativeTvSupported(): boolean {
  try {
    return nativeModule?.isSupported() ?? false;
  } catch {
    return false;
  }
}

export function getMjlumTvDisplayModule(): MjlumTvDisplayNative | null {
  return nativeModule;
}

export const MjlumAirPlayPickerView: ComponentType<MjlumAirPlayPickerProps> | null =
  nativeAirPlayPicker;
