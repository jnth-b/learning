import { useMemo, useState } from 'react';
import { Play, Plus, Shuffle } from 'lucide-react';
import type {
  LibraryFilter,
  LibrarySort,
  PlayHistoryEntry,
  Playlist,
  Track,
} from '../types/music';
import { TrackRow } from './TrackRow';

interface LibraryViewProps {
  tracks: Track[];
  playlists: Playlist[];
  history: PlayHistoryEntry[];
  activeFilter: LibraryFilter;
  searchQuery: string;
  currentTrackId: string | null;
  isPlaying: boolean;
  accentHex: string;
  onChangeFilter: (filter: LibraryFilter) => void;
  onPlayTrack: (track: Track, contextIds: string[]) => void;
  onPlayQueue: (trackIds: string[], shuffle?: boolean) => void;
  onToggleFavorite: (trackId: string) => void;
  onPlayNext: (trackId: string) => void;
  onAddToQueue: (trackId: string) => void;
  onAddToPlaylist: (playlistId: string, trackId: string) => void;
  onEditTrack: (track: Track) => void;
  onDeleteTrack: (trackId: string) => void;
  onOpenAddMusic: () => void;
}

const FILTERS: { id: LibraryFilter; label: string }[] = [
  { id: 'all', label: 'All Tracks' },
  { id: 'local', label: 'Local Files' },
  { id: 'youtube', label: 'YouTube' },
  { id: 'favorites', label: 'Favorites' },
  { id: 'history', label: 'History' },
];

export function LibraryView({
  tracks,
  playlists,
  history,
  activeFilter,
  searchQuery,
  currentTrackId,
  isPlaying,
  accentHex,
  onChangeFilter,
  onPlayTrack,
  onPlayQueue,
  onToggleFavorite,
  onPlayNext,
  onAddToQueue,
  onAddToPlaylist,
  onEditTrack,
  onDeleteTrack,
  onOpenAddMusic,
}: LibraryViewProps) {
  const [sortBy, setSortBy] = useState<LibrarySort>('added');

  const filteredTracks = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    let list: Track[];

    if (activeFilter === 'history') {
      const trackById = new Map(tracks.map((t) => [t.id, t]));
      const seen = new Set<string>();
      list = [];
      for (const entry of history) {
        if (seen.has(entry.trackId)) continue;
        const found = trackById.get(entry.trackId);
        if (found) {
          seen.add(found.id);
          list.push(found);
        }
      }
    } else {
      list = tracks.filter((track) => {
        if (activeFilter === 'local') return track.source === 'local' || track.source === 'starter';
        if (activeFilter === 'youtube') return track.source === 'youtube';
        if (activeFilter === 'favorites') return track.isFavorite;
        return true;
      });
    }

    if (q) {
      list = list.filter(
        (t) =>
          t.title.toLowerCase().includes(q) ||
          t.artist.toLowerCase().includes(q) ||
          t.album.toLowerCase().includes(q) ||
          t.formatLabel.toLowerCase().includes(q)
      );
    }

    if (activeFilter !== 'history') {
      list = list.slice().sort((a, b) => {
        if (sortBy === 'title') return a.title.localeCompare(b.title);
        if (sortBy === 'artist') return a.artist.localeCompare(b.artist);
        if (sortBy === 'plays') return b.playCount - a.playCount;
        return b.addedAt - a.addedAt;
      });
    }

    return list;
  }, [tracks, history, activeFilter, searchQuery, sortBy]);

  const filteredIds = filteredTracks.map((t) => t.id);

  const headingLabel =
    FILTERS.find((f) => f.id === activeFilter)?.label ?? 'Library';

  return (
    <div className="space-y-6 pb-8">
      {/* Header Row */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 pt-2">
        <div className="space-y-1">
          <h1 className="font-display text-2xl sm:text-3xl font-semibold tracking-tight text-[#F3F4F6]">
            {headingLabel}
          </h1>
          <p className="text-xs text-[#9CA3AF]">
            {filteredTracks.length} {filteredTracks.length === 1 ? 'track' : 'tracks'}
            {searchQuery.trim() ? ` matching "${searchQuery.trim()}"` : ''}
          </p>
        </div>

        <div className="flex items-center gap-2.5 shrink-0">
          <button
            type="button"
            disabled={filteredIds.length === 0}
            onClick={() => onPlayQueue(filteredIds, false)}
            className="h-9 px-3.5 rounded-lg text-xs font-medium text-[#0B0C0F] flex items-center gap-1.5 disabled:opacity-40 whitespace-nowrap cursor-pointer"
            style={{ backgroundColor: accentHex }}
          >
            <Play className="w-3.5 h-3.5 fill-current" />
            <span>Play</span>
          </button>
          <button
            type="button"
            disabled={filteredIds.length === 0}
            onClick={() => onPlayQueue(filteredIds, true)}
            className="h-9 px-3.5 rounded-lg text-xs font-medium text-[#E5E7EB] bg-[#16181F] border border-white/[0.09] hover:bg-white/[0.08] flex items-center gap-1.5 disabled:opacity-40 whitespace-nowrap cursor-pointer"
          >
            <Shuffle className="w-3.5 h-3.5" />
            <span>Shuffle</span>
          </button>
        </div>
      </div>

      {/* Segmented Filter Controls & Sort */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-3 pb-1 border-b border-white/[0.07]">
        <div
          role="tablist"
          aria-label="Filter library by source"
          className="flex items-center gap-1 overflow-x-auto pb-2 md:pb-0"
        >
          {FILTERS.map((tab) => {
            const active = activeFilter === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => onChangeFilter(tab.id)}
                className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  active
                    ? 'bg-white/[0.12] text-white'
                    : 'text-[#9CA3AF] hover:text-white hover:bg-white/[0.05]'
                }`}
              >
                {tab.label}
              </button>
            );
          })}
        </div>

        {activeFilter !== 'history' && (
          <div className="flex items-center gap-2 pb-2 md:pb-0 shrink-0">
            <label htmlFor="library-sort" className="text-xs text-[#6B7280]">
              Sort by
            </label>
            <select
              id="library-sort"
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value as LibrarySort)}
              className="h-8 px-2.5 rounded-md bg-[#13151A] border border-white/[0.09] text-xs text-[#E5E7EB] focus:outline-none focus:border-white/25"
            >
              <option value="added">Recently added</option>
              <option value="title">Title (A-Z)</option>
              <option value="artist">Artist (A-Z)</option>
              <option value="plays">Most played</option>
            </select>
          </div>
        )}
      </div>

      {/* Track List */}
      {filteredTracks.length === 0 ? (
        <div className="rounded-xl border border-white/[0.08] bg-[#13151A] p-10 text-center space-y-3">
          <p className="text-sm font-medium text-[#E5E7EB]">
            {searchQuery.trim()
              ? 'No matching tracks found.'
              : activeFilter === 'youtube'
                ? 'No YouTube tracks added yet.'
                : activeFilter === 'favorites'
                  ? 'No favorite tracks yet.'
                  : activeFilter === 'history'
                    ? 'No playback history yet.'
                    : 'Your library has no tracks in this view.'}
          </p>
          <p className="text-xs text-[#9CA3AF] max-w-md mx-auto">
            {activeFilter === 'youtube'
              ? 'Paste any YouTube or YouTube Music link via Add Music to stream it ad-free in your personal queue.'
              : activeFilter === 'favorites'
                ? 'Click the heart icon on any track to keep it here.'
                : 'Add local MP3, FLAC, or WAV files or paste a YouTube link.'}
          </p>
          {(activeFilter === 'youtube' || activeFilter === 'local' || activeFilter === 'all') && (
            <button
              type="button"
              onClick={onOpenAddMusic}
              className="mt-2 h-9 px-4 rounded-lg text-xs font-medium text-[#0B0C0F] inline-flex items-center gap-1.5 cursor-pointer"
              style={{ backgroundColor: accentHex }}
            >
              <Plus className="w-3.5 h-3.5" />
              <span>Add Music</span>
            </button>
          )}
        </div>
      ) : (
        <div className="divide-y divide-white/[0.04]">
          {filteredTracks.map((track, idx) => (
            <TrackRow
              key={track.id}
              track={track}
              index={idx}
              isCurrent={currentTrackId === track.id}
              isPlaying={isPlaying}
              accentHex={accentHex}
              playlists={playlists}
              onPlay={(t) => onPlayTrack(t, filteredIds)}
              onToggleFavorite={onToggleFavorite}
              onPlayNext={onPlayNext}
              onAddToQueue={onAddToQueue}
              onAddToPlaylist={onAddToPlaylist}
              onEditTrack={onEditTrack}
              onRemoveAction={() => onDeleteTrack(track.id)}
              removeLabel="Delete from library"
            />
          ))}
        </div>
      )}
    </div>
  );
}
