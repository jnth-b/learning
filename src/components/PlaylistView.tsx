import { useState } from 'react';
import { Check, ListMusic, Pencil, Play, Plus, Shuffle, Trash2, X } from 'lucide-react';
import type { Playlist, Track } from '../types/music';
import { formatTime } from '../utils/musicLogic';
import { AlbumArtwork } from './AlbumArtwork';
import { TrackRow } from './TrackRow';

interface PlaylistViewProps {
  playlist: Playlist;
  allTracks: Track[];
  playlists: Playlist[];
  currentTrackId: string | null;
  isPlaying: boolean;
  accentHex: string;
  onPlayTrack: (track: Track, contextIds: string[]) => void;
  onPlayQueue: (trackIds: string[], shuffle?: boolean) => void;
  onToggleFavorite: (trackId: string) => void;
  onPlayNext: (trackId: string) => void;
  onAddToQueue: (trackId: string) => void;
  onAddToPlaylist: (playlistId: string, trackId: string) => void;
  onRemoveFromPlaylist: (playlistId: string, trackId: string) => void;
  onUpdatePlaylist: (playlistId: string, updates: { name: string; description: string }) => void;
  onDeletePlaylist: (playlistId: string) => void;
  onEditTrack: (track: Track) => void;
}

export function PlaylistView({
  playlist,
  allTracks,
  playlists,
  currentTrackId,
  isPlaying,
  accentHex,
  onPlayTrack,
  onPlayQueue,
  onToggleFavorite,
  onPlayNext,
  onAddToQueue,
  onAddToPlaylist,
  onRemoveFromPlaylist,
  onUpdatePlaylist,
  onDeletePlaylist,
  onEditTrack,
}: PlaylistViewProps) {
  const [editing, setEditing] = useState(false);
  const [nameDraft, setNameDraft] = useState(playlist.name);
  const [descDraft, setDescDraft] = useState(playlist.description);
  const [showAddPicker, setShowAddPicker] = useState(false);

  const trackById = new Map(allTracks.map((t) => [t.id, t]));
  const playlistTracks = playlist.trackIds
    .map((id) => trackById.get(id))
    .filter((t): t is Track => Boolean(t));

  const validIds = playlistTracks.map((t) => t.id);
  const totalDuration = playlistTracks.reduce((acc, t) => acc + (t.duration || 0), 0);
  const availableToAdd = allTracks.filter((t) => !playlist.trackIds.includes(t.id));

  const handleSaveMeta = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = nameDraft.trim();
    if (!trimmed) return;
    onUpdatePlaylist(playlist.id, { name: trimmed, description: descDraft.trim() });
    setEditing(false);
  };

  return (
    <div className="space-y-8 pb-8">
      {/* Playlist Header */}
      <div className="flex flex-col sm:flex-row gap-6 items-start sm:items-end pt-2">
        {playlistTracks[0] ? (
          <AlbumArtwork track={playlistTracks[0]} size="xl" />
        ) : (
          <div className="w-40 h-40 rounded-xl bg-[#13151A] border border-white/[0.08] flex items-center justify-center text-[#6B7280] shrink-0">
            <ListMusic className="w-10 h-10" />
          </div>
        )}

        <div className="flex-1 min-w-0 space-y-3">
          {editing ? (
            <form onSubmit={handleSaveMeta} className="space-y-2.5 max-w-md">
              <input
                type="text"
                value={nameDraft}
                onChange={(e) => setNameDraft(e.target.value)}
                aria-label="Playlist name"
                className="w-full px-3 py-2 rounded-lg bg-[#1B1E25] border border-white/15 text-base font-semibold text-white focus:outline-none focus:border-white/35"
                required
              />
              <input
                type="text"
                value={descDraft}
                onChange={(e) => setDescDraft(e.target.value)}
                placeholder="Add an optional description"
                aria-label="Playlist description"
                className="w-full px-3 py-2 rounded-lg bg-[#1B1E25] border border-white/12 text-xs text-[#D1D5DB] placeholder:text-[#6B7280] focus:outline-none focus:border-white/35"
              />
              <div className="flex items-center gap-2">
                <button
                  type="submit"
                  className="h-8 px-3 rounded-md text-xs font-medium bg-white text-[#0B0C0F] inline-flex items-center gap-1 cursor-pointer"
                >
                  <Check className="w-3.5 h-3.5" />
                  <span>Save</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setNameDraft(playlist.name);
                    setDescDraft(playlist.description);
                    setEditing(false);
                  }}
                  className="h-8 px-3 rounded-md text-xs text-[#9CA3AF] hover:text-white inline-flex items-center gap-1 cursor-pointer"
                >
                  <X className="w-3.5 h-3.5" />
                  <span>Cancel</span>
                </button>
              </div>
            </form>
          ) : (
            <>
              <p className="text-xs text-[#9CA3AF]">
                Playlist <span aria-hidden="true">·</span> {playlistTracks.length}{' '}
                {playlistTracks.length === 1 ? 'track' : 'tracks'}{' '}
                {totalDuration > 0 && (
                  <>
                    <span aria-hidden="true">·</span>{' '}
                    <span className="font-mono-tabular">{formatTime(totalDuration)}</span>
                  </>
                )}
              </p>
              <h1 className="font-display text-2xl sm:text-3xl font-semibold tracking-tight text-[#F3F4F6]">
                {playlist.name}
              </h1>
              {playlist.description && (
                <p className="text-sm text-[#9CA3AF] max-w-xl">{playlist.description}</p>
              )}
            </>
          )}

          <div className="flex flex-wrap items-center gap-2.5 pt-1">
            <button
              type="button"
              disabled={validIds.length === 0}
              onClick={() => onPlayQueue(validIds, false)}
              className="h-9 px-4 rounded-lg text-xs font-medium text-[#0B0C0F] inline-flex items-center gap-1.5 disabled:opacity-40 whitespace-nowrap cursor-pointer"
              style={{ backgroundColor: accentHex }}
            >
              <Play className="w-3.5 h-3.5 fill-current" />
              <span>Play playlist</span>
            </button>
            <button
              type="button"
              disabled={validIds.length === 0}
              onClick={() => onPlayQueue(validIds, true)}
              className="h-9 px-3.5 rounded-lg text-xs font-medium text-[#E5E7EB] bg-[#16181F] border border-white/[0.09] hover:bg-white/[0.08] inline-flex items-center gap-1.5 disabled:opacity-40 whitespace-nowrap cursor-pointer"
            >
              <Shuffle className="w-3.5 h-3.5" />
              <span>Shuffle</span>
            </button>
            <button
              type="button"
              onClick={() => setShowAddPicker((v) => !v)}
              className="h-9 px-3.5 rounded-lg text-xs font-medium text-[#D1D5DB] bg-[#16181F] border border-white/[0.09] hover:bg-white/[0.08] inline-flex items-center gap-1.5 whitespace-nowrap cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>Add tracks</span>
            </button>
            <button
              type="button"
              onClick={() => {
                setNameDraft(playlist.name);
                setDescDraft(playlist.description);
                setEditing(true);
              }}
              aria-label={`Edit playlist ${playlist.name}`}
              className="h-9 px-3 rounded-lg text-xs text-[#9CA3AF] hover:text-white hover:bg-white/[0.06] inline-flex items-center gap-1.5 cursor-pointer"
            >
              <Pencil className="w-3.5 h-3.5" />
              <span>Edit</span>
            </button>
            <button
              type="button"
              onClick={() => onDeletePlaylist(playlist.id)}
              aria-label={`Delete playlist ${playlist.name}`}
              className="h-9 px-3 rounded-lg text-xs text-[#F87171]/80 hover:text-[#F87171] hover:bg-white/[0.06] inline-flex items-center gap-1.5 cursor-pointer"
            >
              <Trash2 className="w-3.5 h-3.5" />
              <span>Delete</span>
            </button>
          </div>
        </div>
      </div>

      {/* Inline Track Picker */}
      {showAddPicker && (
        <div className="rounded-xl border border-white/[0.09] bg-[#13151A] p-4 space-y-3">
          <div className="flex items-center justify-between">
            <h2 className="text-xs font-medium text-[#D1D5DB]">Add tracks from your library</h2>
            <button
              type="button"
              onClick={() => setShowAddPicker(false)}
              aria-label="Close track picker"
              className="text-xs text-[#9CA3AF] hover:text-white"
            >
              Done
            </button>
          </div>
          {availableToAdd.length === 0 ? (
            <p className="text-xs text-[#6B7280]">All tracks in your library are already in this playlist.</p>
          ) : (
            <div className="max-h-56 overflow-y-auto divide-y divide-white/[0.05]">
              {availableToAdd.map((track) => (
                <div key={track.id} className="flex items-center justify-between gap-3 py-2">
                  <div className="min-w-0">
                    <div className="text-xs font-medium text-[#F3F4F6] truncate">{track.title}</div>
                    <div className="text-[11px] text-[#9CA3AF] truncate">{track.artist}</div>
                  </div>
                  <button
                    type="button"
                    onClick={() => onAddToPlaylist(playlist.id, track.id)}
                    className="h-7 px-2.5 rounded-md text-xs font-medium bg-white/[0.08] text-white hover:bg-white/[0.15] shrink-0 cursor-pointer"
                  >
                    Add
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* Playlist Tracklist */}
      {playlistTracks.length === 0 ? (
        <div className="rounded-xl border border-white/[0.08] bg-[#13151A] p-10 text-center space-y-2">
          <p className="text-sm text-[#D1D5DB]">This playlist has no tracks yet.</p>
          <p className="text-xs text-[#9CA3AF]">
            Click "Add tracks" above or use the row menu on any song in your library.
          </p>
        </div>
      ) : (
        <div className="divide-y divide-white/[0.04]">
          {playlistTracks.map((track, idx) => (
            <TrackRow
              key={`${track.id}-${idx}`}
              track={track}
              index={idx}
              isCurrent={currentTrackId === track.id}
              isPlaying={isPlaying}
              accentHex={accentHex}
              playlists={playlists}
              onPlay={(t) => onPlayTrack(t, validIds)}
              onToggleFavorite={onToggleFavorite}
              onPlayNext={onPlayNext}
              onAddToQueue={onAddToQueue}
              onAddToPlaylist={onAddToPlaylist}
              onEditTrack={onEditTrack}
              onRemoveAction={() => onRemoveFromPlaylist(playlist.id, track.id)}
              removeLabel="Remove from playlist"
            />
          ))}
        </div>
      )}
    </div>
  );
}
