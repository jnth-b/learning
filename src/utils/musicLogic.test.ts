import test from 'node:test';
import assert from 'node:assert/strict';
import {
  clampAdaptiveAccent,
  computeSleepFadeVolume,
  findActiveLrcIndex,
  formatTime,
  getNextQueueIndex,
  getPrevQueueIndex,
  mergeBackupData,
  parseFilenameMetadata,
  parseLrc,
  parseYouTubeId,
  reorderList,
  serializeBackup,
  validateAndParseBackup,
} from './musicLogic';
import type { Playlist, Track } from '../types/music';

test('parseYouTubeId extracts valid 11-char IDs from YouTube & YTM URLs', () => {
  assert.equal(parseYouTubeId('https://www.youtube.com/watch?v=jfKfPfyJRdk'), 'jfKfPfyJRdk');
  assert.equal(parseYouTubeId('https://music.youtube.com/watch?v=5qap5aO4i9A&list=RDAMVM'), '5qap5aO4i9A');
  assert.equal(parseYouTubeId('https://youtu.be/dQw4w9WgXcQ?t=42'), 'dQw4w9WgXcQ');
  assert.equal(parseYouTubeId('youtube.com/shorts/abc123DEF_-'), 'abc123DEF_-');
  assert.equal(parseYouTubeId('jfKfPfyJRdk'), 'jfKfPfyJRdk');
  assert.equal(parseYouTubeId('https://example.com/watch?v=jfKfPfyJRdk'), null);
  assert.equal(parseYouTubeId('not-a-valid-url'), null);
});

test('formatTime renders crisp m:ss and h:mm:ss', () => {
  assert.equal(formatTime(0), '0:00');
  assert.equal(formatTime(65), '1:05');
  assert.equal(formatTime(3661), '1:01:01');
  assert.equal(formatTime(-5), '0:00');
  assert.equal(formatTime(Number.NaN), '0:00');
});

test('parseLrc parses multi-timestamp LRC lines and findActiveLrcIndex finds active line', () => {
  const sample = `
[ti:Midnight Tape]
[ar:Kaito Mori]
[00:05.50]First line plays
[00:12.00][00:24.50]Repeated chorus line
[00:18.25]Bridge unfolds
`;
  const parsed = parseLrc(sample);
  assert.equal(parsed.length, 4);
  assert.equal(parsed[0].time, 5.5);
  assert.equal(parsed[1].time, 12);
  assert.equal(parsed[2].time, 18.25);
  assert.equal(parsed[3].time, 24.5);

  assert.equal(findActiveLrcIndex(parsed, 2), -1);
  assert.equal(findActiveLrcIndex(parsed, 5.5), 0);
  assert.equal(findActiveLrcIndex(parsed, 15), 1);
  assert.equal(findActiveLrcIndex(parsed, 19), 2);
  assert.equal(findActiveLrcIndex(parsed, 30), 3);
});

test('queue reordering and next/prev navigation respect repeat and shuffle rules', () => {
  assert.deepEqual(reorderList(['a', 'b', 'c', 'd'], 0, 2), ['b', 'c', 'a', 'd']);
  assert.deepEqual(reorderList(['a', 'b'], 0, 5), ['a', 'b']);

  assert.equal(getNextQueueIndex(3, 0, 'off', false), 1);
  assert.equal(getNextQueueIndex(3, 2, 'off', false), null);
  assert.equal(getNextQueueIndex(3, 2, 'all', false), 0);
  assert.equal(getNextQueueIndex(3, 1, 'one', false), 1);
  assert.equal(getNextQueueIndex(3, 1, 'off', true, () => 0.4), 2); // avoids staying on index 1

  assert.deepEqual(getPrevQueueIndex(3, 2, 10, 'off'), { index: 2, restartCurrent: true });
  assert.deepEqual(getPrevQueueIndex(3, 2, 1, 'off'), { index: 1, restartCurrent: false });
  assert.deepEqual(getPrevQueueIndex(3, 0, 1, 'all'), { index: 2, restartCurrent: false });
});

test('clampAdaptiveAccent produces valid clamped studio hex accents', () => {
  assert.match(clampAdaptiveAccent('#050505'), /^#[0-9A-F]{6}$/);
  assert.match(clampAdaptiveAccent('#FFFFFF'), /^#[0-9A-F]{6}$/);
  assert.equal(clampAdaptiveAccent('invalid'), '#E59852');
});

test('computeSleepFadeVolume smoothly fades during final 5 seconds', () => {
  assert.equal(computeSleepFadeVolume(10, 0.8), 0.8);
  assert.equal(computeSleepFadeVolume(2.5, 0.8), 0.4);
  assert.equal(computeSleepFadeVolume(0, 0.8), 0);
});

test('parseFilenameMetadata cleans track numbers, underscores, and Artist - Title format', () => {
  assert.deepEqual(parseFilenameMetadata('04 - Boards of Canada - Dayvan Cowboy.flac'), {
    artist: 'Boards of Canada',
    title: 'Dayvan Cowboy',
    formatLabel: 'FLAC',
  });
  assert.deepEqual(parseFilenameMetadata('midnight_rain_session.mp3'), {
    artist: 'Local Archive',
    title: 'midnight rain session',
    formatLabel: 'MP3',
  });
});

test('backup serialization, validation, and merge round-trip cleanly', () => {
  const sampleTrack: Track = {
    id: 'trk-1',
    title: 'Night Drive',
    artist: 'Maren Sol',
    album: 'Velvet Sessions',
    duration: 210,
    source: 'youtube',
    youtubeId: 'jfKfPfyJRdk',
    accentHex: '#E85D75',
    formatLabel: 'YouTube',
    addedAt: 1700000000000,
    playCount: 3,
    isFavorite: true,
  };
  const samplePlaylist: Playlist = {
    id: 'pl-1',
    name: 'Focus',
    description: 'Late night studio',
    trackIds: ['trk-1'],
    createdAt: 1700000000000,
    updatedAt: 1700000000000,
  };

  const payload = serializeBackup({
    tracks: [sampleTrack],
    playlists: [samplePlaylist],
    history: [{ trackId: 'trk-1', playedAt: 1700000001000 }],
    eq: {
      enabled: true,
      presetName: 'Studio Warm',
      gains: [2, 1, 0, -1, 1, 2],
      customPresets: [],
    },
  });

  const parsed = validateAndParseBackup(JSON.stringify(payload));
  assert.equal(parsed.ok, true);
  if (parsed.ok) {
    assert.equal(parsed.data.tracks.length, 1);
    assert.equal(parsed.data.playlists[0].name, 'Focus');
    const merged = mergeBackupData(
      { tracks: [sampleTrack], playlists: [], history: [] },
      parsed.data
    );
    assert.equal(merged.tracks.length, 1);
    assert.equal(merged.playlists.length, 1);
  }

  const bad = validateAndParseBackup('{"version": 99}');
  assert.equal(bad.ok, false);
});
