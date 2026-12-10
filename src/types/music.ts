export type TrackSource = 'starter' | 'local' | 'youtube';

export type ArtworkMotif =
  | 'amber-tape'
  | 'cobalt-drift'
  | 'emerald-moss'
  | 'crimson-velvet'
  | 'ochre-desert'
  | 'violet-dusk'
  | 'vinyl-slate';

export interface Track {
  id: string;
  title: string;
  artist: string;
  album: string;
  duration: number; // seconds
  source: TrackSource;
  youtubeId?: string;
  audioBlobKey?: string;
  coverUrl?: string;
  coverBlobKey?: string;
  artworkMotif?: ArtworkMotif;
  accentHex: string;
  lrcLyrics?: string;
  plainLyrics?: string;
  formatLabel: string;
  starterSeed?: number;
  addedAt: number;
  playCount: number;
  isFavorite: boolean;
}

export interface Playlist {
  id: string;
  name: string;
  description: string;
  trackIds: string[];
  createdAt: number;
  updatedAt: number;
}

export interface PlayHistoryEntry {
  trackId: string;
  playedAt: number;
}

export type RepeatMode = 'off' | 'all' | 'one';

export type DrawerTab = 'queue' | 'lyrics' | 'studio' | null;

export type MainView =
  | { kind: 'home' }
  | { kind: 'library'; filter: LibraryFilter }
  | { kind: 'playlist'; playlistId: string };

export type LibraryFilter = 'all' | 'local' | 'youtube' | 'favorites' | 'history';

export type LibrarySort = 'added' | 'title' | 'artist' | 'plays';

export interface EqPreset {
  name: string;
  gains: [number, number, number, number, number, number];
}

export interface SleepTimerState {
  mode: 'off' | 'duration' | 'end-of-track';
  endsAt: number | null;
  totalSeconds: number;
}

export interface LrcLine {
  time: number; // seconds
  text: string;
}

export interface LibraryBackupV1 {
  version: 1;
  exportedAt: string;
  app: 'Cadence';
  tracks: Omit<Track, 'coverBlobKey'>[];
  playlists: Playlist[];
  history: PlayHistoryEntry[];
  eq: {
    enabled: boolean;
    presetName: string;
    gains: [number, number, number, number, number, number];
    customPresets: EqPreset[];
  };
}
