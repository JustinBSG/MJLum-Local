import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import {
  createDisconnectedSpotifyState,
  interpolateSpotifyProgress,
  parseSpotifyPlaybackResponse,
  resolveOfflineSpotifyState,
  SPOTIFY_EXPIRED_MSG,
  SPOTIFY_FORBIDDEN_SUGGESTION,
  SPOTIFY_NOT_CONNECTED_MSG,
  SPOTIFY_OFFLINE_ERROR_MSG,
} from './spotify-logic.ts';

describe('spotify-logic', () => {
  it('handles disconnected, expired (401/403), and empty (204) states', () => {
    const disc = createDisconnectedSpotifyState(1000);
    assert.equal(disc.status, 'disconnected');
    assert.equal(disc.message, SPOTIFY_NOT_CONNECTED_MSG);

    const exp401 = parseSpotifyPlaybackResponse(401, null, 2000);
    assert.equal(exp401.status, 'expired');
    assert.equal(exp401.message, SPOTIFY_EXPIRED_MSG);

    const exp403 = parseSpotifyPlaybackResponse(403, {}, 2000);
    assert.equal(exp403.status, 'expired');
    assert.equal(exp403.suggestion, SPOTIFY_FORBIDDEN_SUGGESTION);

    const empty = parseSpotifyPlaybackResponse(204, null, 3000);
    assert.equal(empty.status, 'empty');
    assert.equal(empty.isPlaying, false);
  });

  it('parses playing and paused tracks picking the largest album artwork image', () => {
    const body = {
      is_playing: true,
      progress_ms: 123_000,
      currently_playing_type: 'track',
      item: {
        name: '胭脂扣',
        duration_ms: 239_000,
        artists: [{ name: 'Novel Fergus' }, { name: 'Guest' }],
        album: {
          images: [
            { url: 'https://img.example/small.jpg', width: 64, height: 64 },
            { url: 'https://img.example/large.jpg', width: 640, height: 640 },
          ],
        },
      },
    };
    const playing = parseSpotifyPlaybackResponse(200, body, 5000);
    assert.equal(playing.status, 'playing');
    assert.equal(playing.isPlaying, true);
    assert.equal(playing.title, '胭脂扣');
    assert.equal(playing.artist, 'Novel Fergus, Guest');
    assert.equal(playing.albumArtUrl, 'https://img.example/large.jpg');
    assert.equal(playing.durationMs, 239_000);
    assert.equal(playing.progressMs, 123_000);

    const paused = parseSpotifyPlaybackResponse(200, { ...body, is_playing: false }, 6000);
    assert.equal(paused.status, 'paused');
    assert.equal(paused.isPlaying, false);
  });

  it('keeps podcasts and ads visible instead of hiding them', () => {
    const episode = parseSpotifyPlaybackResponse(
      200,
      {
        is_playing: true,
        progress_ms: 10_000,
        currently_playing_type: 'episode',
        item: {
          name: '第 12 集',
          duration_ms: 1_800_000,
          show: {
            name: '香港麻雀電台',
            images: [{ url: 'https://img.example/show.jpg', width: 300, height: 300 }],
          },
        },
      },
      7000,
    );
    assert.equal(episode.status, 'playing');
    assert.equal(episode.mediaType, 'episode');
    assert.equal(episode.title, '第 12 集');
    assert.equal(episode.artist, '香港麻雀電台');
    assert.equal(episode.albumArtUrl, 'https://img.example/show.jpg');

    const ad = parseSpotifyPlaybackResponse(
      200,
      {
        is_playing: true,
        progress_ms: 5000,
        currently_playing_type: 'ad',
        item: null,
      },
      8000,
    );
    assert.equal(ad.status, 'playing');
    assert.equal(ad.mediaType, 'ad');
    assert.equal(ad.title, 'Spotify 廣告');
    assert.equal(ad.artist, '廣告');
  });

  it('interpolates real-time progress while playing and freezes when paused', () => {
    const playing = parseSpotifyPlaybackResponse(
      200,
      {
        is_playing: true,
        progress_ms: 60_000,
        currently_playing_type: 'track',
        item: { name: 'Song', duration_ms: 100_000, artists: [{ name: 'A' }] },
      },
      10_000,
    );
    const ticked = interpolateSpotifyProgress(playing, 25_000);
    assert.equal(ticked.elapsedMs, 75_000);
    assert.equal(ticked.remainingMs, 25_000);
    assert.equal(ticked.ratio, 0.75);

    const clamped = interpolateSpotifyProgress(playing, 999_000);
    assert.equal(clamped.elapsedMs, 100_000);
    assert.equal(clamped.remainingMs, 0);
    assert.equal(clamped.ratio, 1);

    const paused = { ...playing, isPlaying: false, status: 'paused' as const };
    const frozen = interpolateSpotifyProgress(paused, 25_000);
    assert.equal(frozen.elapsedMs, 60_000);
  });

  it('handles offline downloaded tracks, loading state, and offline error with suggestion', () => {
    const downloaded = resolveOfflineSpotifyState(
      {
        title: '離線歌曲',
        artist: '本地歌手',
        albumArtDataUri: 'data:image/jpeg;base64,abc',
        durationMs: 180_000,
        progressMs: 12_000,
        isPlaying: true,
      },
      false,
      1000,
    );
    assert.equal(downloaded.status, 'playing');
    assert.equal(downloaded.albumArtDataUri, 'data:image/jpeg;base64,abc');

    const loading = resolveOfflineSpotifyState(null, true, 1000);
    assert.equal(loading.status, 'offline_loading');

    const err = resolveOfflineSpotifyState(null, false, 1000);
    assert.equal(err.status, 'offline_error');
    assert.equal(err.message, SPOTIFY_OFFLINE_ERROR_MSG);
    assert.ok((err.suggestion ?? '').length > 0);
  });
});
