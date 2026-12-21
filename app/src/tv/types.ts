import type { ProgressDisplay, Wind } from '../session/types.ts';
import type { TvTheme, TvTimeFormat } from './settings-types.ts';

export type TvSceneMode = 'active' | 'idle' | 'error';

export type TvConnectionMode = 'idle' | 'airplay' | 'miracast' | 'lan';

export type TvBalanceSign = 'pos' | 'neg' | 'zero';

export type TvSeatCard = {
  wind: Wind;
  windLabel: string;
  playerId: string;
  name: string;
  avatar: string;
  avatarSvg: string | null;
  balanceText: string;
  balanceSign: TvBalanceSign;
  isDealer: boolean;
  dealerBadge: string | null;
  deltaText: string | null;
  deltaSign: TvBalanceSign | null;
};

export type TvUnseatedPlayer = {
  playerId: string;
  name: string;
  avatar: string;
  avatarSvg: string | null;
  balanceText: string;
  balanceSign: TvBalanceSign;
};

export type TvLatestHand = {
  id: string;
  summary: string;
  deltasByPlayerId: Record<string, { text: string; sign: TvBalanceSign }>;
  shownAtMs: number;
  expiresAtMs: number;
};

export type TvDiceOverlay = {
  rolling: boolean;
  count: number;
  faces: number[];
  total: number | null;
  seat: string | null;
  updatedAtMs: number;
};

export type TvSpotifyStatus =
  | 'disconnected'
  | 'expired'
  | 'empty'
  | 'playing'
  | 'paused'
  | 'offline_loading'
  | 'offline_error';

export type TvSpotifyState = {
  status: TvSpotifyStatus;
  isPlaying: boolean;
  title?: string;
  artist?: string;
  albumArtUrl?: string;
  albumArtDataUri?: string;
  durationMs?: number;
  progressMs?: number;
  updatedAtMs: number;
  mediaType?: 'track' | 'episode' | 'ad';
  message?: string;
  suggestion?: string;
};

export type TvPhoneStatus = {
  timeText: string;
  dateText: string;
  timeFormat: TvTimeFormat;
  batteryPercent: number | null;
  isCharging: boolean;
  isLowPowerMode: boolean;
  isLowBattery: boolean;
  wifiConnected: boolean;
  wifiStrength?: TvWifiStrength;
  networkType: 'wifi' | 'cellular' | 'offline';
};

export type TvWifiStrength = 0 | 1 | 2 | 3;

export type TvErrorOverlay = {
  title: string;
  suggestion: string;
};

export type TvConnectionNoticeKind = 'connected' | 'reconnected' | 'disconnected';

export type TvConnectionNotice = {
  id: number;
  kind: TvConnectionNoticeKind;
  title: string;
  message?: string;
};

export type TvSessionSnapshot = {
  rulesName: string;
  paymentLabel: string;
  handCount: number;
  progressDisplay: ProgressDisplay;
  roundWind: Wind;
  seatWind: Wind;
  windText: string;
  trackDealer: boolean;
  jackpotEnabled: boolean;
  poolText: string;
  playerFormat: 'four' | 'three';
  seats: TvSeatCard[];
  unseated: TvUnseatedPlayer[];
};

export type TvDisplayPayload = {
  version: number;
  updatedAtMs: number;
  scene: TvSceneMode;
  theme: TvTheme;
  error: TvErrorOverlay | null;
  connectionNotice?: TvConnectionNotice | null;
  session: TvSessionSnapshot | null;
  latestHand: TvLatestHand | null;
  dice: TvDiceOverlay | null;
  spotify: TvSpotifyState;
  phoneStatus: TvPhoneStatus;
};
