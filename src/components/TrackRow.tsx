import { useState } from 'react';
import {
  Heart,
  ListPlus,
  MoreHorizontal,
  Pause,
  Pencil,
  Play,
  Plus,
  Trash2,
} from 'lucide-react';
import type { Playlist, Track } from '../types/music';
import { formatTime } from '../utils/musicLogic';
import { AlbumArtwork } from './AlbumArtwork';

interface TrackRowProps {
  track: Track;
  index?: number;
  isCurrent: boolean;
  isPlaying: boolean;
  accentHex: string;
  playlists: Playlist[];
  onPlay: (track: Track) => void;
  onToggleFavorite: (trackId: string) => void;
  onPlayNext: (trackId: string) => void;
  onAddToQueue: (trackId: string) => void;
  onAddToPlaylist: (playlistId: string, trackId: string) => void;
  onEditTrack: (track: Track) => void;
  onRemoveAction?: () => void;
  removeLabel?: string;
}

export function TrackRow({
  track,
  index,
  isCurrent,
  isPlaying,
  accentHex,
  playlists,
  onPlay,
  onToggleFavorite,
  onPlayNext,
  onAddToQueue,
  onAddToPlaylist,
  onEditTrack,
  onRemoveAction,
  removeLabel = 'Delete track',
}: TrackRowProps) {
  const [menuOpen, setMenuOpen] = useState(false);

  return (
    <div
      className={`group relative flex items-center gap-3.5 px-3 py-2 rounded-lg transition-colors ${
        isCurrent ? 'bg-white/[0.07]' : 'hover:bg-white/[0.04]'
      }`}
    >
      {/* Optional Index */}
      {typeof index === 'number' && (
        <span className="hidden sm:block w-5 text-right font-mono-tabular text-xs text-[#6B7280] shrink-0">
          {index + 1}
        </span>
      )}

      {/* Cover Art + Play/Pause Button */}
      <button
        type="button"
        onClick={() => onPlay(track)}
        aria-label={isCurrent && isPlaying ? `Pause ${track.title}` : `Play ${track.title}`}
        className="relative shrink-0 rounded-lg focus-visible:outline-2 focus-visible:outline-white cursor-pointer"
      >
        <AlbumArtwork track={track} size="sm" />
        <span
          className={`absolute inset-0 rounded-lg flex items-center justify-center bg-black/55 transition-opacity ${
            isCurrent ? 'opacity-100' : 'opacity-0 group-hover:opacity-100 group-focus-within:opacity-100'
          }`}
        >
          {isCurrent && isPlaying ? (
            <Pause className="w-4 h-4 text-white fill-white" />
          ) : (
            <Play className="w-4 h-4 text-white fill-white ml-0.5" />
          )}
        </span>
      </button>

      {/* Primary Title & Artist */}
      <div className="min-w-0 flex-1">
        <button
          type="button"
          onClick={() => onPlay(track)}
          className="block w-full text-left truncate text-sm font-medium transition-colors cursor-pointer"
          style={isCurrent ? { color: accentHex } : undefined}
        >
          {track.title}
        </button>
        <div className="flex items-center gap-1.5 text-xs text-[#9CA3AF] truncate mt-0.5">
          <span className="truncate">{track.artist}</span>
          <span aria-hidden="true">·</span>
          <span className="text-[#6B7280] truncate">{track.formatLabel}</span>
        </div>
      </div>

      {/* Album Column (Desktop) */}
      <div className="hidden md:block w-44 lg:w-52 truncate text-xs text-[#6B7280]">
        {track.album}
      </div>

      {/* Favorite Toggle */}
      <button
        type="button"
        onClick={() => onToggleFavorite(track.id)}
        aria-label={
          track.isFavorite
            ? `Remove ${track.title} from favorites`
            : `Add ${track.title} to favorites`
        }
        aria-pressed={track.isFavorite}
        className={`w-9 h-9 rounded-md flex items-center justify-center transition-colors shrink-0 cursor-pointer ${
          track.isFavorite
            ? 'text-white'
            : 'text-[#6B7280] opacity-70 hover:opacity-100 hover:text-white'
        }`}
      >
        <Heart
          className="w-4 h-4"
          style={track.isFavorite ? { color: accentHex, fill: accentHex } : undefined}
        />
      </button>

      {/* Duration */}
      <span className="font-mono-tabular text-xs text-[#9CA3AF] w-11 text-right shrink-0">
        {track.duration > 0 ? formatTime(track.duration) : '--:--'}
      </span>

      {/* Row Actions Menu */}
      <div className="relative shrink-0">
        <button
          type="button"
          onClick={() => setMenuOpen((v) => !v)}
          aria-label={`More actions for ${track.title}`}
          aria-expanded={menuOpen}
          className="w-9 h-9 rounded-md flex items-center justify-center text-[#9CA3AF] hover:text-white hover:bg-white/[0.08] transition-colors cursor-pointer"
        >
          <MoreHorizontal className="w-4 h-4" />
        </button>

        {menuOpen && (
          <>
            <div
              className="fixed inset-0 z-30"
              onClick={() => setMenuOpen(false)}
              aria-hidden="true"
            />
            <div className="absolute right-0 top-10 z-40 w-52 rounded-xl bg-[#1B1E25] border border-white/12 shadow-2xl py-1.5 text-xs">
              <button
                type="button"
                onClick={() => {
                  onPlayNext(track.id);
                  setMenuOpen(false);
                }}
                className="w-full px-3.5 py-2 text-left text-[#E5E7EB] hover:bg-white/[0.07] flex items-center gap-2.5"
              >
                <ListPlus className="w-3.5 h-3.5 text-[#9CA3AF]" />
                <span>Play next</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  onAddToQueue(track.id);
                  setMenuOpen(false);
                }}
                className="w-full px-3.5 py-2 text-left text-[#E5E7EB] hover:bg-white/[0.07] flex items-center gap-2.5"
              >
                <Plus className="w-3.5 h-3.5 text-[#9CA3AF]" />
                <span>Add to queue</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  onEditTrack(track);
                  setMenuOpen(false);
                }}
                className="w-full px-3.5 py-2 text-left text-[#E5E7EB] hover:bg-white/[0.07] flex items-center gap-2.5"
              >
                <Pencil className="w-3.5 h-3.5 text-[#9CA3AF]" />
                <span>Edit details &amp; lyrics</span>
              </button>

              {playlists.length > 0 && (
                <div className="my-1 pt-1 border-t border-white/[0.08]">
                  <div className="px-3.5 py-1 text-[11px] text-[#6B7280]">Add to playlist</div>
                  {playlists.map((pl) => (
                    <button
                      key={pl.id}
                      type="button"
                      onClick={() => {
                        onAddToPlaylist(pl.id, track.id);
                        setMenuOpen(false);
                      }}
                      className="w-full px-3.5 py-1.5 text-left text-[#D1D5DB] hover:bg-white/[0.07] truncate"
                    >
                      {pl.name}
                    </button>
                  ))}
                </div>
              )}

              {onRemoveAction && (
                <div className="mt-1 pt-1 border-t border-white/[0.08]">
                  <button
                    type="button"
                    onClick={() => {
                      onRemoveAction();
                      setMenuOpen(false);
                    }}
                    className="w-full px-3.5 py-2 text-left text-[#F87171] hover:bg-white/[0.07] flex items-center gap-2.5"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                    <span>{removeLabel}</span>
                  </button>
                </div>
              )}
            </div>
          </>
        )}
      </div>
    </div>
  );
}
