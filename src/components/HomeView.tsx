import { Play, Pause, Shuffle, ListMusic, Plus } from 'lucide-react';
import type { MainView, PlayHistoryEntry, Playlist, Track } from '../types/music';
import { formatTime } from '../utils/musicLogic';
import { AlbumArtwork } from './AlbumArtwork';

interface HomeViewProps {
  tracks: Track[];
  playlists: Playlist[];
  history: PlayHistoryEntry[];
  currentTrackId: string | null;
  isPlaying: boolean;
  accentHex: string;
  onPlayTrack: (track: Track, contextIds?: string[]) => void;
  onPlayQueue: (trackIds: string[], shuffle?: boolean) => void;
  onNavigate: (view: MainView) => void;
  onOpenAddMusic: () => void;
}

export function HomeView({
  tracks,
  playlists,
  history,
  currentTrackId,
  isPlaying,
  accentHex,
  onPlayTrack,
  onPlayQueue,
  onNavigate,
  onOpenAddMusic,
}: HomeViewProps) {
  const trackById = new Map(tracks.map((t) => [t.id, t]));
  const quickPicks = tracks.slice(0, 6);

  const recentTracks: Track[] = [];
  const seenRecent = new Set<string>();
  for (const entry of history) {
    if (seenRecent.has(entry.trackId)) continue;
    const found = trackById.get(entry.trackId);
    if (found) {
      seenRecent.add(found.id);
      recentTracks.push(found);
    }
    if (recentTracks.length >= 6) break;
  }

  const allIds = tracks.map((t) => t.id);

  return (
    <div className="space-y-10 pb-8">
      {/* Studio Focal Header */}
      <section className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 pt-2">
        <div className="space-y-1.5">
          <p className="text-xs text-[#9CA3AF]">
            Personal Archive <span aria-hidden="true">·</span> {tracks.length}{' '}
            {tracks.length === 1 ? 'track' : 'tracks'} <span aria-hidden="true">·</span>{' '}
            {playlists.length} {playlists.length === 1 ? 'playlist' : 'playlists'}
          </p>
          <h1
            className="font-display text-2xl sm:text-3xl font-semibold tracking-tight text-[#F3F4F6]"
            style={{ textWrap: 'balance' }}
          >
            Your listening room
          </h1>
        </div>

        <div className="flex items-center gap-2.5 shrink-0">
          <button
            type="button"
            disabled={allIds.length === 0}
            onClick={() => onPlayQueue(allIds, false)}
            className="h-10 px-4 rounded-lg text-sm font-medium text-[#0B0C0F] flex items-center gap-2 transition-opacity hover:opacity-90 disabled:opacity-40 whitespace-nowrap cursor-pointer"
            style={{ backgroundColor: accentHex }}
          >
            <Play className="w-4 h-4 fill-current" />
            <span>Play all</span>
          </button>
          <button
            type="button"
            disabled={allIds.length === 0}
            onClick={() => onPlayQueue(allIds, true)}
            className="h-10 px-4 rounded-lg text-sm font-medium text-[#E5E7EB] bg-[#16181F] border border-white/[0.09] hover:bg-white/[0.08] flex items-center gap-2 transition-colors disabled:opacity-40 whitespace-nowrap cursor-pointer"
          >
            <Shuffle className="w-4 h-4" />
            <span>Shuffle</span>
          </button>
        </div>
      </section>

      {/* Quick Picks Grid */}
      <section aria-labelledby="quick-picks-heading" className="space-y-4">
        <div className="flex items-center justify-between gap-4">
          <h2 id="quick-picks-heading" className="font-display text-lg font-semibold text-[#F3F4F6]">
            Quick picks
          </h2>
          <button
            type="button"
            onClick={() => onNavigate({ kind: 'library', filter: 'all' })}
            className="text-xs font-medium text-[#9CA3AF] hover:text-white transition-colors whitespace-nowrap cursor-pointer"
          >
            Open full library
          </button>
        </div>

        {quickPicks.length === 0 ? (
          <div className="rounded-xl border border-white/[0.08] bg-[#13151A] p-8 text-center space-y-3">
            <p className="text-sm text-[#D1D5DB]">Your personal library is empty.</p>
            <p className="text-xs text-[#9CA3AF]">
              Import local audio files (MP3, FLAC, WAV) or paste a YouTube link to start listening.
            </p>
            <button
              type="button"
              onClick={onOpenAddMusic}
              className="mt-2 h-9 px-4 rounded-lg text-xs font-medium text-[#0B0C0F] inline-flex items-center gap-1.5 cursor-pointer"
              style={{ backgroundColor: accentHex }}
            >
              <Plus className="w-3.5 h-3.5" />
              <span>Add Music</span>
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-3">
            {quickPicks.map((track) => {
              const active = currentTrackId === track.id;
              return (
                <button
                  key={track.id}
                  type="button"
                  onClick={() => onPlayTrack(track, allIds)}
                  aria-label={active && isPlaying ? `Pause ${track.title}` : `Play ${track.title}`}
                  className={`group flex items-center gap-3.5 p-3 rounded-xl border text-left transition-colors cursor-pointer ${
                    active
                      ? 'bg-[#181B22] border-white/18'
                      : 'bg-[#13151A] border-white/[0.07] hover:bg-[#181B22] hover:border-white/[0.12]'
                  }`}
                >
                  <div className="relative shrink-0">
                    <AlbumArtwork track={track} size="md" />
                    <span
                      className={`absolute inset-0 rounded-lg flex items-center justify-center bg-black/50 transition-opacity ${
                        active ? 'opacity-100' : 'opacity-0 group-hover:opacity-100'
                      }`}
                    >
                      {active && isPlaying ? (
                        <Pause className="w-5 h-5 text-white fill-white" />
                      ) : (
                        <Play className="w-5 h-5 text-white fill-white ml-0.5" />
                      )}
                    </span>
                  </div>

                  <div className="min-w-0 flex-1">
                    <div
                      className="text-sm font-medium truncate"
                      style={active ? { color: accentHex } : undefined}
                    >
                      {track.title}
                    </div>
                    <div className="text-xs text-[#9CA3AF] truncate mt-0.5">{track.artist}</div>
                    <div className="flex items-center gap-1.5 text-[11px] text-[#6B7280] mt-1">
                      <span className="truncate">{track.formatLabel}</span>
                      <span aria-hidden="true">·</span>
                      <span className="font-mono-tabular shrink-0">
                        {track.duration > 0 ? formatTime(track.duration) : '--:--'}
                      </span>
                    </div>
                  </div>
                </button>
              );
            })}
          </div>
        )}
      </section>

      {/* Recently Played */}
      {recentTracks.length > 0 && (
        <section aria-labelledby="recently-played-heading" className="space-y-4">
          <div className="flex items-center justify-between gap-4">
            <h2
              id="recently-played-heading"
              className="font-display text-lg font-semibold text-[#F3F4F6]"
            >
              Recently played
            </h2>
            <button
              type="button"
              onClick={() => onNavigate({ kind: 'library', filter: 'history' })}
              className="text-xs font-medium text-[#9CA3AF] hover:text-white transition-colors whitespace-nowrap cursor-pointer"
            >
              View history
            </button>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-4">
            {recentTracks.map((track) => {
              const active = currentTrackId === track.id;
              return (
                <button
                  key={track.id}
                  type="button"
                  onClick={() =>
                    onPlayTrack(
                      track,
                      recentTracks.map((t) => t.id)
                    )
                  }
                  className="group text-left space-y-2.5 focus-visible:outline-2 focus-visible:outline-white rounded-xl cursor-pointer"
                >
                  <div className="relative">
                    <AlbumArtwork track={track} size="lg" />
                    <span
                      className={`absolute bottom-2.5 right-2.5 w-9 h-9 rounded-full flex items-center justify-center shadow-lg transition-all ${
                        active
                          ? 'opacity-100 translate-y-0'
                          : 'opacity-0 translate-y-1 group-hover:opacity-100 group-hover:translate-y-0'
                      }`}
                      style={{ backgroundColor: accentHex, color: '#0B0C0F' }}
                    >
                      {active && isPlaying ? (
                        <Pause className="w-4 h-4 fill-current" />
                      ) : (
                        <Play className="w-4 h-4 fill-current ml-0.5" />
                      )}
                    </span>
                  </div>
                  <div className="space-y-0.5">
                    <div
                      className="text-sm font-medium truncate"
                      style={active ? { color: accentHex } : undefined}
                    >
                      {track.title}
                    </div>
                    <div className="text-xs text-[#9CA3AF] truncate">{track.artist}</div>
                  </div>
                </button>
              );
            })}
          </div>
        </section>
      )}

      {/* Playlists */}
      <section aria-labelledby="playlists-heading" className="space-y-4">
        <h2 id="playlists-heading" className="font-display text-lg font-semibold text-[#F3F4F6]">
          Your playlists
        </h2>

        {playlists.length === 0 ? (
          <p className="text-sm text-[#9CA3AF]">
            Create a playlist from the sidebar or save your current queue.
          </p>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {playlists.map((playlist) => {
              const coverTrack = playlist.trackIds
                .map((id) => trackById.get(id))
                .find((t): t is Track => Boolean(t));
              return (
                <div
                  key={playlist.id}
                  className="group rounded-xl border border-white/[0.07] bg-[#13151A] hover:bg-[#181B22] hover:border-white/[0.12] transition-colors p-4 flex items-center gap-4"
                >
                  <button
                    type="button"
                    onClick={() => onNavigate({ kind: 'playlist', playlistId: playlist.id })}
                    className="flex items-center gap-4 min-w-0 flex-1 text-left cursor-pointer"
                  >
                    {coverTrack ? (
                      <AlbumArtwork track={coverTrack} size="md" />
                    ) : (
                      <div className="w-14 h-14 rounded-lg bg-[#1B1E25] border border-white/10 flex items-center justify-center shrink-0 text-[#6B7280]">
                        <ListMusic className="w-5 h-5" />
                      </div>
                    )}
                    <div className="min-w-0 flex-1">
                      <div className="text-sm font-semibold text-[#F3F4F6] truncate">
                        {playlist.name}
                      </div>
                      <p className="text-xs text-[#9CA3AF] truncate mt-0.5">
                        {playlist.description || 'Personal playlist'}
                      </p>
                      <div className="text-[11px] text-[#6B7280] font-mono-tabular mt-1">
                        {playlist.trackIds.length}{' '}
                        {playlist.trackIds.length === 1 ? 'track' : 'tracks'}
                      </div>
                    </div>
                  </button>

                  {playlist.trackIds.length > 0 && (
                    <button
                      type="button"
                      onClick={() => onPlayQueue(playlist.trackIds, false)}
                      aria-label={`Play playlist ${playlist.name}`}
                      className="w-10 h-10 rounded-full flex items-center justify-center shrink-0 bg-white/[0.08] text-white hover:bg-white hover:text-[#0B0C0F] transition-colors cursor-pointer"
                    >
                      <Play className="w-4 h-4 fill-current ml-0.5" />
                    </button>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </section>
    </div>
  );
}
