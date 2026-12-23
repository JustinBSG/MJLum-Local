import { Platform } from 'react-native';
import {
  AuthRequest,
  exchangeCodeAsync,
  makeRedirectUri,
  refreshAsync,
  ResponseType,
  type AuthSessionResult,
  type DiscoveryDocument,
} from 'expo-auth-session';
import Constants from 'expo-constants';
import { deleteItemAsync, getItemAsync, setItemAsync } from 'expo-secure-store';
import { maybeCompleteAuthSession } from 'expo-web-browser';

import { getMjlumTvDisplayModule } from '../../modules/mjlum-tv-display';

import {
  createDisconnectedSpotifyState,
  createExpiredSpotifyState,
  parseSpotifyPlaybackResponse,
  resolveOfflineSpotifyState,
  SPOTIFY_SCOPES,
  type OfflineTrack,
  type SpotifyTokens,
} from './spotify-logic.ts';
import type { TvSpotifyState } from './types.ts';

maybeCompleteAuthSession();

const TOKEN_STORAGE_KEY = 'mjlum.spotify.tokens';
const CURRENTLY_PLAYING_URL = 'https://api.spotify.com/v1/me/player/currently-playing?additional_types=track,episode';

export const SPOTIFY_DISCOVERY: DiscoveryDocument = {
  authorizationEndpoint: 'https://accounts.spotify.com/authorize',
  tokenEndpoint: 'https://accounts.spotify.com/api/token',
};

let memoryTokens: SpotifyTokens | null = null;
const artworkCache = new Map<string, string>();

export function resolveSpotifyClientId(overrideClientId?: string): string {
  const fromSetting = overrideClientId?.trim();
  if (fromSetting) return fromSetting;
  const fromEnv = process.env.EXPO_PUBLIC_SPOTIFY_CLIENT_ID?.trim();
  if (fromEnv) return fromEnv;
  const extra = Constants.expoConfig?.extra as { spotifyClientId?: unknown } | undefined;
  return typeof extra?.spotifyClientId === 'string' ? extra.spotifyClientId.trim() : '';
}

export function getSpotifyRedirectUri(): string {
  return makeRedirectUri({
    scheme: 'mjlum',
    path: 'spotify-callback',
  });
}

export async function loadSpotifyTokens(): Promise<SpotifyTokens | null> {
  if (Platform.OS === 'web') return memoryTokens;
  try {
    const raw = await getItemAsync(TOKEN_STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<SpotifyTokens>;
    if (typeof parsed.accessToken !== 'string' || typeof parsed.expiresAtMs !== 'number') {
      return null;
    }
    return {
      accessToken: parsed.accessToken,
      refreshToken: typeof parsed.refreshToken === 'string' ? parsed.refreshToken : null,
      expiresAtMs: parsed.expiresAtMs,
    };
  } catch {
    return null;
  }
}

export async function saveSpotifyTokens(tokens: SpotifyTokens): Promise<void> {
  memoryTokens = tokens;
  if (Platform.OS === 'web') return;
  try {
    await setItemAsync(TOKEN_STORAGE_KEY, JSON.stringify(tokens));
  } catch {
    // Keep in-memory copy if secure store fails.
  }
}

export function clearSpotifyArtworkCache(): void {
  artworkCache.clear();
}

export async function disconnectSpotify(): Promise<void> {
  memoryTokens = null;
  artworkCache.clear();
  if (Platform.OS === 'web') return;
  try {
    await deleteItemAsync(TOKEN_STORAGE_KEY);
  } catch {
    // Ignore delete errors on cleanup.
  }
}

export async function connectSpotifyWithPkce(clientId: string): Promise<SpotifyTokens> {
  const trimmed = clientId.trim();
  if (!trimmed) {
    throw new Error('請先設定 Spotify Client ID。');
  }
  const redirectUri = getSpotifyRedirectUri();
  const request = new AuthRequest({
    clientId: trimmed,
    scopes: [...SPOTIFY_SCOPES],
    usePKCE: true,
    responseType: ResponseType.Code,
    redirectUri,
  });

  let result: AuthSessionResult;
  const nativeMod = getMjlumTvDisplayModule();
  if (Platform.OS === 'ios' && typeof nativeMod?.openAuthSession === 'function') {
    const authUrl = await request.makeAuthUrlAsync(SPOTIFY_DISCOVERY);
    const authRes = await nativeMod.openAuthSession(authUrl, redirectUri);
    if (authRes.type === 'success' && authRes.url) {
      result = request.parseReturnUrl(authRes.url);
    } else if (authRes.error) {
      throw new Error(`無法開啟 Spotify 授權視窗：${authRes.error}`);
    } else {
      throw new Error('已取消 Spotify 授權。');
    }
  } else {
    result = await request.promptAsync(SPOTIFY_DISCOVERY);
  }

  if (result.type === 'error') {
    const detail =
      result.error?.description ||
      result.error?.message ||
      result.params?.error ||
      '未知錯誤';
    throw new Error(`Spotify 授權失敗：${detail}`);
  }
  if (result.type !== 'success' || !result.params.code) {
    throw new Error('已取消 Spotify 授權。');
  }

  const tokenResponse = await exchangeCodeAsync(
    {
      clientId: trimmed,
      code: result.params.code,
      redirectUri,
      extraParams: request.codeVerifier ? { code_verifier: request.codeVerifier } : undefined,
    },
    SPOTIFY_DISCOVERY,
  );

  const tokens: SpotifyTokens = {
    accessToken: tokenResponse.accessToken,
    refreshToken: tokenResponse.refreshToken ?? null,
    expiresAtMs: Date.now() + (tokenResponse.expiresIn ?? 3600) * 1000,
  };
  await saveSpotifyTokens(tokens);
  return tokens;
}

async function refreshTokensIfNeeded(
  tokens: SpotifyTokens,
  clientId: string,
  nowMs: number,
): Promise<SpotifyTokens | 'expired'> {
  if (tokens.expiresAtMs - nowMs > 60_000) return tokens;
  if (!tokens.refreshToken || !clientId.trim()) return 'expired';
  try {
    const refreshed = await refreshAsync(
      {
        clientId: clientId.trim(),
        refreshToken: tokens.refreshToken,
      },
      SPOTIFY_DISCOVERY,
    );
    const next: SpotifyTokens = {
      accessToken: refreshed.accessToken,
      refreshToken: refreshed.refreshToken ?? tokens.refreshToken,
      expiresAtMs: nowMs + (refreshed.expiresIn ?? 3600) * 1000,
    };
    await saveSpotifyTokens(next);
    return next;
  } catch {
    return 'expired';
  }
}

const MAX_ARTWORK_CACHE_ENTRIES = 4;

function arrayBufferToBase64(buffer: ArrayBuffer): string {
  const bytes = new Uint8Array(buffer);
  const chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/';
  const chunks = new Array<string>(Math.ceil(bytes.length / 3));
  let out = 0;
  for (let i = 0; i < bytes.length; i += 3) {
    const a = bytes[i] ?? 0;
    const b = bytes[i + 1] ?? 0;
    const c = bytes[i + 2] ?? 0;
    chunks[out++] =
      chars[a >> 2] +
      chars[((a & 3) << 4) | (b >> 4)] +
      (i + 1 < bytes.length ? chars[((b & 15) << 2) | (c >> 6)] : '=') +
      (i + 2 < bytes.length ? chars[c & 63] : '=');
  }
  return chunks.join('');
}

async function fetchArtworkDataUri(url: string): Promise<string | undefined> {
  const cached = artworkCache.get(url);
  if (cached) {
    artworkCache.delete(url);
    artworkCache.set(url, cached);
    return cached;
  }
  try {
    const res = await fetch(url);
    if (!res.ok) return undefined;
    const contentType = res.headers.get('content-type') || 'image/jpeg';
    const buf = await res.arrayBuffer();
    if (buf.byteLength > 2 * 1024 * 1024) return undefined;
    const dataUri = `data:${contentType};base64,${arrayBufferToBase64(buf)}`;
    if (artworkCache.size >= MAX_ARTWORK_CACHE_ENTRIES) {
      const oldestKey = artworkCache.keys().next().value;
      if (oldestKey) artworkCache.delete(oldestKey);
    }
    artworkCache.set(url, dataUri);
    return dataUri;
  } catch {
    return undefined;
  }
}

export async function fetchSpotifyNowPlaying(options: {
  tokens: SpotifyTokens | null;
  clientId: string;
  isOffline: boolean;
  appRemoteTrack?: OfflineTrack | null;
  nowMs?: number;
}): Promise<{ state: TvSpotifyState; tokens: SpotifyTokens | null }> {
  const nowMs = options.nowMs ?? Date.now();
  if (!options.tokens) {
    return { state: createDisconnectedSpotifyState(nowMs), tokens: null };
  }

  if (options.isOffline) {
    return {
      state: resolveOfflineSpotifyState(options.appRemoteTrack ?? null, false, nowMs),
      tokens: options.tokens,
    };
  }

  const activeTokens = await refreshTokensIfNeeded(options.tokens, options.clientId, nowMs);
  if (activeTokens === 'expired') {
    return { state: createExpiredSpotifyState(nowMs), tokens: options.tokens };
  }

  try {
    const response = await fetch(CURRENTLY_PLAYING_URL, {
      headers: {
        Authorization: `Bearer ${activeTokens.accessToken}`,
      },
    });
    if (response.status === 204) {
      return { state: parseSpotifyPlaybackResponse(204, null, nowMs), tokens: activeTokens };
    }
    if (response.status === 401 || response.status === 403) {
      return {
        state: parseSpotifyPlaybackResponse(response.status, null, nowMs),
        tokens: activeTokens,
      };
    }
    if (!response.ok) {
      return {
        state: resolveOfflineSpotifyState(options.appRemoteTrack ?? null, false, nowMs),
        tokens: activeTokens,
      };
    }

    const body: unknown = await response.json();
    const responseAtMs = options.nowMs ?? Date.now();
    const parsed = parseSpotifyPlaybackResponse(response.status, body, responseAtMs);
    if (parsed.albumArtUrl) {
      const dataUri = await fetchArtworkDataUri(parsed.albumArtUrl);
      if (dataUri) {
        return {
          state: { ...parsed, albumArtDataUri: dataUri },
          tokens: activeTokens,
        };
      }
    }
    return { state: parsed, tokens: activeTokens };
  } catch {
    return {
      state: resolveOfflineSpotifyState(options.appRemoteTrack ?? null, false, nowMs),
      tokens: activeTokens,
    };
  }
}
