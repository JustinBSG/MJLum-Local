import type { TvSpotifyState } from './types.ts';

export const SPOTIFY_SCOPES = [
  'user-read-currently-playing',
  'user-read-playback-state',
] as const;

export const SPOTIFY_NOT_CONNECTED_MSG = '尚未連接 Spotify';

export const SPOTIFY_EXPIRED_MSG =
  'Spotify 連線已過期，請在手機應用程式內重新連接。';

export const SPOTIFY_FORBIDDEN_SUGGESTION =
  '請確認此 Spotify 帳戶為開發者應用程式擁有者（具 Premium）或已加入 Spotify Developer Dashboard 的 User Management 名單，然後重新連接。';

export const SPOTIFY_OFFLINE_ERROR_MSG = '無法讀取未下載的歌曲資訊';

export const SPOTIFY_OFFLINE_SUGGESTION =
  '請檢查手機網絡連線，或在 Spotify 播放已下載的歌曲。';

export type SpotifyTokens = {
  accessToken: string;
  refreshToken: string | null;
  expiresAtMs: number;
};

export type OfflineTrack = {
  title: string;
  artist: string;
  albumArtDataUri?: string;
  durationMs: number;
  progressMs: number;
  isPlaying: boolean;
  mediaType?: 'track' | 'episode' | 'ad';
};

type SpotifyImage = { url?: unknown; width?: unknown; height?: unknown };
type SpotifyArtist = { name?: unknown };
type SpotifyItem = {
  name?: unknown;
  duration_ms?: unknown;
  artists?: SpotifyArtist[];
  album?: { images?: SpotifyImage[] };
  show?: { name?: unknown; images?: SpotifyImage[] };
  images?: SpotifyImage[];
};
type SpotifyPlaybackBody = {
  is_playing?: unknown;
  progress_ms?: unknown;
  currently_playing_type?: unknown;
  item?: SpotifyItem | null;
};

function pickLargestSquareImageUrl(images: unknown): string | undefined {
  if (!Array.isArray(images)) return undefined;
  let bestUrl: string | undefined;
  let bestArea = -1;
  for (const raw of images) {
    if (!raw || typeof raw !== 'object') continue;
    const img = raw as SpotifyImage;
    if (typeof img.url !== 'string' || img.url.trim() === '') continue;
    const w = typeof img.width === 'number' && Number.isFinite(img.width) ? img.width : 0;
    const h = typeof img.height === 'number' && Number.isFinite(img.height) ? img.height : 0;
    const area = w * h;
    if (area > bestArea) {
      bestArea = area;
      bestUrl = img.url;
    }
  }
  return bestUrl;
}

export function createDisconnectedSpotifyState(nowMs: number): TvSpotifyState {
  return {
    status: 'disconnected',
    isPlaying: false,
    updatedAtMs: nowMs,
    message: SPOTIFY_NOT_CONNECTED_MSG,
  };
}

export function createExpiredSpotifyState(nowMs: number): TvSpotifyState {
  return {
    status: 'expired',
    isPlaying: false,
    updatedAtMs: nowMs,
    message: SPOTIFY_EXPIRED_MSG,
  };
}

export function parseSpotifyPlaybackResponse(
  httpStatus: number,
  body: unknown,
  nowMs: number,
): TvSpotifyState {
  if (httpStatus === 401) {
    return createExpiredSpotifyState(nowMs);
  }
  if (httpStatus === 403) {
    return {
      ...createExpiredSpotifyState(nowMs),
      suggestion: SPOTIFY_FORBIDDEN_SUGGESTION,
    };
  }
  if (httpStatus === 204 || !body || typeof body !== 'object') {
    return { status: 'empty', isPlaying: false, updatedAtMs: nowMs };
  }

  const data = body as SpotifyPlaybackBody;
  const mediaRaw = data.currently_playing_type;
  const isPlaying = data.is_playing === true;
  const progressMs =
    typeof data.progress_ms === 'number' && Number.isFinite(data.progress_ms)
      ? Math.max(0, Math.round(data.progress_ms))
      : 0;

  if (mediaRaw === 'ad') {
    const adItem = data.item;
    const adTitle =
      adItem && typeof adItem.name === 'string' && adItem.name.trim() !== ''
        ? adItem.name.trim()
        : 'Spotify 廣告';
    const adDuration =
      adItem && typeof adItem.duration_ms === 'number' && Number.isFinite(adItem.duration_ms)
        ? Math.max(0, Math.round(adItem.duration_ms))
        : undefined;
    return {
      status: isPlaying ? 'playing' : 'paused',
      isPlaying,
      title: adTitle,
      artist: '廣告',
      durationMs: adDuration,
      progressMs,
      updatedAtMs: nowMs,
      mediaType: 'ad',
    };
  }

  const item = data.item;
  if (!item || typeof item !== 'object') {
    return { status: 'empty', isPlaying: false, updatedAtMs: nowMs };
  }

  const isEpisode = mediaRaw === 'episode';
  const title =
    typeof item.name === 'string' && item.name.trim() !== ''
      ? item.name.trim()
      : isEpisode
        ? 'Podcast'
        : '未知曲目';

  let artist = '';
  if (isEpisode) {
    artist =
      item.show && typeof item.show.name === 'string' ? item.show.name.trim() : 'Podcast';
  } else if (Array.isArray(item.artists)) {
    artist = item.artists
      .map((a) => (a && typeof a.name === 'string' ? a.name.trim() : ''))
      .filter(Boolean)
      .join(', ');
  }

  const albumArtUrl = isEpisode
    ? pickLargestSquareImageUrl(item.images) ?? pickLargestSquareImageUrl(item.show?.images)
    : pickLargestSquareImageUrl(item.album?.images);

  const durationMs =
    typeof item.duration_ms === 'number' && Number.isFinite(item.duration_ms)
      ? Math.max(0, Math.round(item.duration_ms))
      : undefined;

  return {
    status: isPlaying ? 'playing' : 'paused',
    isPlaying,
    title,
    artist: artist || undefined,
    albumArtUrl,
    durationMs,
    progressMs,
    updatedAtMs: nowMs,
    mediaType: isEpisode ? 'episode' : 'track',
  };
}

export function interpolateSpotifyProgress(
  state: TvSpotifyState,
  nowMs: number,
): { elapsedMs: number; remainingMs: number; ratio: number } {
  const duration = Math.max(0, state.durationMs ?? 0);
  const baseProgress = Math.max(0, state.progressMs ?? 0);
  const delta = state.isPlaying ? Math.max(0, nowMs - state.updatedAtMs) : 0;
  const elapsedMs = duration > 0 ? Math.min(duration, baseProgress + delta) : baseProgress + delta;
  const remainingMs = duration > 0 ? Math.max(0, duration - elapsedMs) : 0;
  const ratio = duration > 0 ? Math.min(1, Math.max(0, elapsedMs / duration)) : 0;
  return { elapsedMs, remainingMs, ratio };
}

export function resolveOfflineSpotifyState(
  appRemoteTrack: OfflineTrack | null,
  isLoading: boolean,
  nowMs: number,
): TvSpotifyState {
  if (appRemoteTrack) {
    return {
      status: appRemoteTrack.isPlaying ? 'playing' : 'paused',
      isPlaying: appRemoteTrack.isPlaying,
      title: appRemoteTrack.title,
      artist: appRemoteTrack.artist,
      albumArtDataUri: appRemoteTrack.albumArtDataUri,
      durationMs: appRemoteTrack.durationMs,
      progressMs: appRemoteTrack.progressMs,
      updatedAtMs: nowMs,
      mediaType: appRemoteTrack.mediaType ?? 'track',
    };
  }
  if (isLoading) {
    return {
      status: 'offline_loading',
      isPlaying: false,
      updatedAtMs: nowMs,
      message: '正在讀取歌曲資訊…',
    };
  }
  return {
    status: 'offline_error',
    isPlaying: false,
    updatedAtMs: nowMs,
    message: SPOTIFY_OFFLINE_ERROR_MSG,
    suggestion: SPOTIFY_OFFLINE_SUGGESTION,
  };
}
