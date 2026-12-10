import type {
  EqPreset,
  LibraryBackupV1,
  LrcLine,
  PlayHistoryEntry,
  Playlist,
  RepeatMode,
  Track,
} from '../types/music';

const YT_ID_REGEX = /^[A-Za-z0-9_-]{11}$/;

/**
 * Extracts a canonical 11-character YouTube video ID from any standard YouTube,
 * YouTube Music, shortened youtu.be, embed, or shorts URL (or a raw 11-char ID).
 */
export function parseYouTubeId(rawInput: string): string | null {
  const input = rawInput.trim();
  if (!input) return null;
  if (YT_ID_REGEX.test(input)) return input;

  let url: URL;
  try {
    url = new URL(input.startsWith('http') ? input : `https://${input}`);
  } catch {
    return null;
  }

  const host = url.hostname.replace(/^www\./, '').toLowerCase();
  if (host === 'youtu.be') {
    const candidate = url.pathname.split('/').filter(Boolean)[0] ?? '';
    return YT_ID_REGEX.test(candidate) ? candidate : null;
  }

  if (
    host === 'youtube.com' ||
    host === 'm.youtube.com' ||
    host === 'music.youtube.com' ||
    host === 'youtube-nocookie.com'
  ) {
    const vParam = url.searchParams.get('v');
    if (vParam && YT_ID_REGEX.test(vParam)) return vParam;

    const segments = url.pathname.split('/').filter(Boolean);
    if (
      segments.length >= 2 &&
      (segments[0] === 'embed' ||
        segments[0] === 'shorts' ||
        segments[0] === 'live' ||
        segments[0] === 'v')
    ) {
      return YT_ID_REGEX.test(segments[1]) ? segments[1] : null;
    }
  }

  return null;
}

export function getYouTubeThumbnail(videoId: string): string {
  return `https://i.ytimg.com/vi/${videoId}/hqdefault.jpg`;
}

/**
 * Formats seconds into tabular-friendly m:ss or h:mm:ss timecodes.
 */
export function formatTime(seconds: number): string {
  if (!Number.isFinite(seconds) || seconds < 0) return '0:00';
  const total = Math.floor(seconds);
  const hours = Math.floor(total / 3600);
  const mins = Math.floor((total % 3600) / 60);
  const secs = total % 60;
  const paddedSecs = secs.toString().padStart(2, '0');
  if (hours > 0) {
    return `${hours}:${mins.toString().padStart(2, '0')}:${paddedSecs}`;
  }
  return `${mins}:${paddedSecs}`;
}

/**
 * Parses standard LRC synced lyrics (`[mm:ss.xx]`, `[mm:ss.xxx]`, `[mm:ss]`),
 * supporting multiple timestamps per line and sorting chronologically.
 */
export function parseLrc(lrcText: string): LrcLine[] {
  if (!lrcText || !lrcText.trim()) return [];
  const timestampRegex = /\[(\d{1,2}):(\d{2})(?:\.(\d{1,3}))?\]/g;
  const results: LrcLine[] = [];

  for (const rawLine of lrcText.split(/\r?\n/)) {
    const line = rawLine.trim();
    if (!line) continue;

    const times: number[] = [];
    let match: RegExpExecArray | null;
    timestampRegex.lastIndex = 0;
    while ((match = timestampRegex.exec(line)) !== null) {
      const minutes = parseInt(match[1], 10);
      const seconds = parseInt(match[2], 10);
      const fracRaw = match[3] ?? '0';
      const frac =
        fracRaw.length === 3
          ? parseInt(fracRaw, 10) / 1000
          : fracRaw.length === 2
            ? parseInt(fracRaw, 10) / 100
            : parseInt(fracRaw, 10) / 10;
      times.push(minutes * 60 + seconds + frac);
    }

    if (times.length === 0) continue;
    const text = line.replace(timestampRegex, '').trim();
    if (!text) continue;

    for (const time of times) {
      results.push({ time, text });
    }
  }

  return results.sort((a, b) => a.time - b.time);
}

/**
 * Finds the active lyric line index for a given playback time using binary search.
 * Returns -1 when playback is before the first timestamped line.
 */
export function findActiveLrcIndex(lines: LrcLine[], currentTime: number): number {
  if (lines.length === 0 || currentTime < lines[0].time) return -1;
  let low = 0;
  let high = lines.length - 1;
  let answer = 0;

  while (low <= high) {
    const mid = (low + high) >> 1;
    if (lines[mid].time <= currentTime + 0.08) {
      answer = mid;
      low = mid + 1;
    } else {
      high = mid - 1;
    }
  }

  return answer;
}

/**
 * Pure immutable list reorder helper for drag-and-drop and Up/Down buttons.
 */
export function reorderList<T>(list: T[], fromIndex: number, toIndex: number): T[] {
  if (
    fromIndex === toIndex ||
    fromIndex < 0 ||
    toIndex < 0 ||
    fromIndex >= list.length ||
    toIndex >= list.length
  ) {
    return list.slice();
  }
  const copy = list.slice();
  const [moved] = copy.splice(fromIndex, 1);
  copy.splice(toIndex, 0, moved);
  return copy;
}

/**
 * Computes the next queue index given repeat and shuffle settings.
 */
export function getNextQueueIndex(
  queueLength: number,
  currentIndex: number,
  repeatMode: RepeatMode,
  shuffle: boolean,
  randomFn: () => number = Math.random
): number | null {
  if (queueLength <= 0) return null;
  if (repeatMode === 'one') return currentIndex >= 0 ? currentIndex : 0;

  if (shuffle && queueLength > 1) {
    let candidate = Math.floor(randomFn() * queueLength);
    if (candidate === currentIndex) {
      candidate = (candidate + 1) % queueLength;
    }
    return candidate;
  }

  const next = currentIndex + 1;
  if (next < queueLength) return next;
  if (repeatMode === 'all') return 0;
  return null;
}

/**
 * Computes previous track navigation: restarts current track if past 3 seconds.
 */
export function getPrevQueueIndex(
  queueLength: number,
  currentIndex: number,
  currentTime: number,
  repeatMode: RepeatMode
): { index: number; restartCurrent: boolean } {
  if (queueLength <= 0) return { index: -1, restartCurrent: false };
  if (currentTime > 3) {
    return { index: Math.max(0, currentIndex), restartCurrent: true };
  }
  if (currentIndex > 0) {
    return { index: currentIndex - 1, restartCurrent: false };
  }
  if (repeatMode === 'all') {
    return { index: queueLength - 1, restartCurrent: false };
  }
  return { index: 0, restartCurrent: true };
}

/**
 * Clamps an arbitrary RGB/hex accent color to tasteful luminance & saturation bounds
 * so adaptive tinting stays legible and refined on dark studio obsidian (#0B0C0F).
 */
export function clampAdaptiveAccent(hex: string): string {
  const clean = hex.replace('#', '');
  if (!/^[0-9a-fA-F]{6}$/.test(clean)) return '#E59852';

  const r = parseInt(clean.slice(0, 2), 16) / 255;
  const g = parseInt(clean.slice(2, 4), 16) / 255;
  const b = parseInt(clean.slice(4, 6), 16) / 255;

  const max = Math.max(r, g, b);
  const min = Math.min(r, g, b);
  let h = 0;
  let s = 0;
  const l = (max + min) / 2;

  if (max !== min) {
    const d = max - min;
    s = l > 0.5 ? d / (2 - max - min) : d / (max + min);
    switch (max) {
      case r:
        h = (g - b) / d + (g < b ? 6 : 0);
        break;
      case g:
        h = (b - r) / d + 2;
        break;
      case b:
        h = (r - g) / d + 4;
        break;
    }
    h /= 6;
  }

  const clampedS = Math.min(0.76, Math.max(0.32, s));
  const clampedL = Math.min(0.68, Math.max(0.54, l));

  const hue2rgb = (p: number, q: number, t: number) => {
    let tt = t;
    if (tt < 0) tt += 1;
    if (tt > 1) tt -= 1;
    if (tt < 1 / 6) return p + (q - p) * 6 * tt;
    if (tt < 1 / 2) return q;
    if (tt < 2 / 3) return p + (q - p) * (2 / 3 - tt) * 6;
    return p;
  };

  const q =
    clampedL < 0.5
      ? clampedL * (1 + clampedS)
      : clampedL + clampedS - clampedL * clampedS;
  const p = 2 * clampedL - q;
  const outR = Math.round(hue2rgb(p, q, h + 1 / 3) * 255);
  const outG = Math.round(hue2rgb(p, q, h) * 255);
  const outB = Math.round(hue2rgb(p, q, h - 1 / 3) * 255);

  const toHex = (n: number) => n.toString(16).padStart(2, '0');
  return `#${toHex(outR)}${toHex(outG)}${toHex(outB)}`.toUpperCase();
}

/**
 * Smoothly ramps volume down over the final 5 seconds of a sleep timer.
 */
export function computeSleepFadeVolume(remainingSeconds: number, baseVolume: number): number {
  const safeBase = Math.min(1, Math.max(0, baseVolume));
  if (remainingSeconds <= 0) return 0;
  if (remainingSeconds >= 5) return safeBase;
  return Number((safeBase * (remainingSeconds / 5)).toFixed(4));
}

/**
 * Extracts clean title, artist, and audio format label from an uploaded filename.
 */
export function parseFilenameMetadata(filename: string): {
  title: string;
  artist: string;
  formatLabel: string;
} {
  const trimmed = filename.trim();
  const lastDot = trimmed.lastIndexOf('.');
  const ext = lastDot > 0 ? trimmed.slice(lastDot + 1).toUpperCase() : 'AUDIO';
  const baseName = (lastDot > 0 ? trimmed.slice(0, lastDot) : trimmed)
    .replace(/^\d{1,3}[\s._-]+/, '')
    .replace(/_/g, ' ')
    .trim();

  const parts = baseName.split(/\s+[-–—]\s+/);
  if (parts.length >= 2) {
    return {
      artist: parts[0].trim() || 'Unknown Artist',
      title: parts.slice(1).join(' - ').trim() || baseName || 'Untitled Track',
      formatLabel: ext.slice(0, 6),
    };
  }

  return {
    title: baseName || 'Untitled Track',
    artist: 'Local Archive',
    formatLabel: ext.slice(0, 6),
  };
}

/**
 * Serializes Cadence library state into a portable JSON backup object.
 */
export function serializeBackup(params: {
  tracks: Track[];
  playlists: Playlist[];
  history: PlayHistoryEntry[];
  eq: LibraryBackupV1['eq'];
}): LibraryBackupV1 {
  const sanitizedTracks = params.tracks.map((track) => {
    const { coverBlobKey: _omit, ...rest } = track;
    return {
      ...rest,
      coverUrl: rest.coverUrl?.startsWith('blob:') ? undefined : rest.coverUrl,
    };
  });

  return {
    version: 1,
    exportedAt: new Date().toISOString(),
    app: 'Cadence',
    tracks: sanitizedTracks,
    playlists: params.playlists,
    history: params.history.slice(0, 200),
    eq: params.eq,
  };
}

/**
 * Validates and parses a JSON backup file safely before importing into user state.
 */
export function validateAndParseBackup(
  rawJson: string
): { ok: true; data: LibraryBackupV1 } | { ok: false; error: string } {
  let parsed: unknown;
  try {
    parsed = JSON.parse(rawJson);
  } catch {
    return { ok: false, error: 'File is not valid JSON.' };
  }

  if (!parsed || typeof parsed !== 'object') {
    return { ok: false, error: 'Backup payload must be a JSON object.' };
  }

  const obj = parsed as Record<string, unknown>;
  if (obj.version !== 1 || !Array.isArray(obj.tracks) || !Array.isArray(obj.playlists)) {
    return {
      ok: false,
      error:
        'Unsupported backup schema. Expected a Cadence v1 backup containing tracks and playlists.',
    };
  }

  const validTracks: Track[] = [];
  for (const item of obj.tracks) {
    if (!item || typeof item !== 'object') continue;
    const t = item as Record<string, unknown>;
    if (typeof t.id !== 'string' || typeof t.title !== 'string') continue;
    const source =
      t.source === 'local' || t.source === 'youtube' || t.source === 'starter'
        ? t.source
        : 'youtube';
    validTracks.push({
      id: t.id,
      title: t.title.trim() || 'Untitled',
      artist:
        typeof t.artist === 'string' && t.artist.trim() ? t.artist.trim() : 'Unknown Artist',
      album: typeof t.album === 'string' ? t.album : 'Personal Archive',
      duration:
        typeof t.duration === 'number' && Number.isFinite(t.duration)
          ? Math.max(0, t.duration)
          : 0,
      source,
      youtubeId: typeof t.youtubeId === 'string' ? t.youtubeId : undefined,
      audioBlobKey: typeof t.audioBlobKey === 'string' ? t.audioBlobKey : undefined,
      coverUrl: typeof t.coverUrl === 'string' ? t.coverUrl : undefined,
      artworkMotif:
        typeof t.artworkMotif === 'string' ? (t.artworkMotif as Track['artworkMotif']) : undefined,
      accentHex:
        typeof t.accentHex === 'string' ? clampAdaptiveAccent(t.accentHex) : '#E59852',
      lrcLyrics: typeof t.lrcLyrics === 'string' ? t.lrcLyrics : undefined,
      plainLyrics: typeof t.plainLyrics === 'string' ? t.plainLyrics : undefined,
      formatLabel:
        typeof t.formatLabel === 'string'
          ? t.formatLabel
          : source === 'youtube'
            ? 'YouTube'
            : 'Audio',
      starterSeed: typeof t.starterSeed === 'number' ? t.starterSeed : undefined,
      addedAt: typeof t.addedAt === 'number' ? t.addedAt : Date.now(),
      playCount: typeof t.playCount === 'number' ? Math.max(0, t.playCount) : 0,
      isFavorite: Boolean(t.isFavorite),
    });
  }

  const validPlaylists: Playlist[] = [];
  for (const item of obj.playlists) {
    if (!item || typeof item !== 'object') continue;
    const p = item as Record<string, unknown>;
    if (typeof p.id !== 'string' || typeof p.name !== 'string') continue;
    validPlaylists.push({
      id: p.id,
      name: p.name.trim() || 'Untitled Playlist',
      description: typeof p.description === 'string' ? p.description : '',
      trackIds: Array.isArray(p.trackIds)
        ? p.trackIds.filter((id): id is string => typeof id === 'string')
        : [],
      createdAt: typeof p.createdAt === 'number' ? p.createdAt : Date.now(),
      updatedAt: typeof p.updatedAt === 'number' ? p.updatedAt : Date.now(),
    });
  }

  const validHistory: PlayHistoryEntry[] = Array.isArray(obj.history)
    ? obj.history
        .filter(
          (entry): entry is PlayHistoryEntry =>
            Boolean(entry) &&
            typeof entry === 'object' &&
            typeof (entry as PlayHistoryEntry).trackId === 'string' &&
            typeof (entry as PlayHistoryEntry).playedAt === 'number'
        )
        .slice(0, 200)
    : [];

  const eqObj =
    obj.eq && typeof obj.eq === 'object' ? (obj.eq as Record<string, unknown>) : null;
  const rawGains =
    Array.isArray(eqObj?.gains) && eqObj.gains.length === 6
      ? eqObj.gains.map((n) => (typeof n === 'number' ? Math.max(-12, Math.min(12, n)) : 0))
      : [0, 0, 0, 0, 0, 0];

  const customPresets: EqPreset[] = Array.isArray(eqObj?.customPresets)
    ? eqObj.customPresets.filter(
        (preset): preset is EqPreset =>
          Boolean(preset) &&
          typeof preset === 'object' &&
          typeof (preset as EqPreset).name === 'string' &&
          Array.isArray((preset as EqPreset).gains) &&
          (preset as EqPreset).gains.length === 6
      )
    : [];

  return {
    ok: true,
    data: {
      version: 1,
      exportedAt:
        typeof obj.exportedAt === 'string' ? obj.exportedAt : new Date().toISOString(),
      app: 'Cadence',
      tracks: validTracks,
      playlists: validPlaylists,
      history: validHistory,
      eq: {
        enabled: eqObj ? Boolean(eqObj.enabled) : true,
        presetName: typeof eqObj?.presetName === 'string' ? eqObj.presetName : 'Flat',
        gains: rawGains as [number, number, number, number, number, number],
        customPresets,
      },
    },
  };
}

/**
 * Merges incoming backup tracks & playlists with existing library without duplicates.
 */
export function mergeBackupData(
  current: { tracks: Track[]; playlists: Playlist[]; history: PlayHistoryEntry[] },
  incoming: LibraryBackupV1
): { tracks: Track[]; playlists: Playlist[]; history: PlayHistoryEntry[] } {
  const trackMap = new Map<string, Track>();
  for (const t of current.tracks) trackMap.set(t.id, t);
  for (const t of incoming.tracks) {
    if (!trackMap.has(t.id)) {
      trackMap.set(t.id, t);
    }
  }

  const playlistMap = new Map<string, Playlist>();
  for (const p of current.playlists) playlistMap.set(p.id, p);
  for (const p of incoming.playlists) {
    if (!playlistMap.has(p.id)) {
      playlistMap.set(p.id, p);
    }
  }

  const mergedHistory = [...current.history, ...incoming.history]
    .sort((a, b) => b.playedAt - a.playedAt)
    .slice(0, 200);

  return {
    tracks: Array.from(trackMap.values()),
    playlists: Array.from(playlistMap.values()),
    history: mergedHistory,
  };
}
