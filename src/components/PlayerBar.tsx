import {
  Heart,
  ListOrdered,
  Maximize2,
  Mic2,
  Minimize2,
  Moon,
  Pause,
  Play,
  Repeat,
  Repeat1,
  Shuffle,
  SkipBack,
  SkipForward,
  SlidersHorizontal,
  Video,
  Volume2,
  VolumeX,
} from 'lucide-react';
import type { DrawerTab, RepeatMode, Track } from '../types/music';
import { formatTime } from '../utils/musicLogic';
import { AlbumArtwork } from './AlbumArtwork';

interface PlayerBarProps {
  track: Track | null;
  isPlaying: boolean;
  currentTime: number;
  duration: number;
  volume: number;
  isMuted: boolean;
  shuffle: boolean;
  repeatMode: RepeatMode;
  activeDrawer: DrawerTab;
  showVideo: boolean;
  isMiniPlayer: boolean;
  sleepRemainingSec: number | null;
  sleepEndOfTrack: boolean;
  accentHex: string;
  onTogglePlay: () => void;
  onPrev: () => void;
  onNext: () => void;
  onSeek: (time: number) => void;
  onVolumeChange: (vol: number) => void;
  onToggleMute: () => void;
  onToggleShuffle: () => void;
  onCycleRepeat: () => void;
  onToggleFavorite: (trackId: string) => void;
  onToggleDrawer: (tab: Exclude<DrawerTab, null>) => void;
  onToggleVideo: () => void;
  onToggleMiniPlayer: () => void;
}

export function PlayerBar({
  track,
  isPlaying,
  currentTime,
  duration,
  volume,
  isMuted,
  shuffle,
  repeatMode,
  activeDrawer,
  showVideo,
  isMiniPlayer,
  sleepRemainingSec,
  sleepEndOfTrack,
  accentHex,
  onTogglePlay,
  onPrev,
  onNext,
  onSeek,
  onVolumeChange,
  onToggleMute,
  onToggleShuffle,
  onCycleRepeat,
  onToggleFavorite,
  onToggleDrawer,
  onToggleVideo,
  onToggleMiniPlayer,
}: PlayerBarProps) {
  const safeDuration = duration > 0 ? duration : track?.duration || 0;
  const progressPct = safeDuration > 0 ? Math.min(100, (currentTime / safeDuration) * 100) : 0;
  const sleepActive = sleepEndOfTrack || (sleepRemainingSec !== null && sleepRemainingSec > 0);

  // Floating Compact Mini-Player Mode (desktop)
  if (isMiniPlayer && track) {
    return (
      <div
        role="region"
        aria-label="Floating mini player"
        className="fixed bottom-16 lg:bottom-5 right-4 lg:right-5 z-40 w-[312px] rounded-xl bg-[#14171D]/95 backdrop-blur-xl border border-white/12 shadow-2xl overflow-hidden"
      >
        {/* Top thin progress bar */}
        <div className="h-1 w-full bg-white/[0.08]">
          <div
            className="h-full transition-[width] duration-150"
            style={{ width: `${progressPct}%`, backgroundColor: accentHex }}
          />
        </div>

        <div className="p-3 flex items-center gap-3">
          <AlbumArtwork track={track} size="sm" />
          <div className="min-w-0 flex-1">
            <div className="text-xs font-medium text-white truncate">{track.title}</div>
            <div className="text-[11px] text-[#9CA3AF] truncate">{track.artist}</div>
          </div>

          <div className="flex items-center gap-1 shrink-0">
            <button
              type="button"
              onClick={onPrev}
              aria-label="Previous track"
              className="w-8 h-8 rounded-md flex items-center justify-center text-[#D1D5DB] hover:text-white hover:bg-white/[0.08] cursor-pointer"
            >
              <SkipBack className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={onTogglePlay}
              aria-label={isPlaying ? 'Pause' : 'Play'}
              className="w-8 h-8 rounded-full flex items-center justify-center text-[#0B0C0F] cursor-pointer"
              style={{ backgroundColor: accentHex }}
            >
              {isPlaying ? (
                <Pause className="w-3.5 h-3.5 fill-current" />
              ) : (
                <Play className="w-3.5 h-3.5 fill-current ml-0.5" />
              )}
            </button>
            <button
              type="button"
              onClick={onNext}
              aria-label="Next track"
              className="w-8 h-8 rounded-md flex items-center justify-center text-[#D1D5DB] hover:text-white hover:bg-white/[0.08] cursor-pointer"
            >
              <SkipForward className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={onToggleMiniPlayer}
              aria-label="Expand full player bar"
              className="w-8 h-8 rounded-md flex items-center justify-center text-[#9CA3AF] hover:text-white hover:bg-white/[0.08] cursor-pointer"
            >
              <Maximize2 className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <footer
      role="region"
      aria-label="Playback controls"
      className="fixed bottom-[52px] lg:bottom-0 left-0 right-0 z-30 h-[58px] lg:h-[84px] bg-[#111318]/95 backdrop-blur-xl border-t border-white/[0.08]"
    >
      {/* Mobile slim progress edge */}
      <div className="lg:hidden absolute top-0 left-0 right-0 h-[2px] bg-white/[0.08]">
        <div
          className="h-full"
          style={{ width: `${progressPct}%`, backgroundColor: accentHex }}
        />
      </div>

      <div className="h-full px-3 sm:px-5 flex items-center justify-between gap-2.5 lg:gap-6">
        {/* Left: Active Track Metadata */}
        <div className="flex items-center gap-2.5 sm:gap-3 min-w-0 flex-1 lg:flex-none lg:w-[300px]">
          {track ? (
            <>
              <AlbumArtwork track={track} size="sm" />
              <div className="min-w-0 flex-1">
                <div className="text-sm font-medium text-[#F3F4F6] truncate">{track.title}</div>
                <div className="text-xs text-[#9CA3AF] truncate flex items-center gap-1.5">
                  <span className="truncate">{track.artist}</span>
                  <span className="hidden sm:inline" aria-hidden="true">
                    ·
                  </span>
                  <span className="hidden sm:inline text-[#6B7280] shrink-0">
                    {track.formatLabel}
                  </span>
                </div>
              </div>
              <button
                type="button"
                onClick={() => onToggleFavorite(track.id)}
                aria-label={track.isFavorite ? 'Remove current track from favorites' : 'Favorite current track'}
                aria-pressed={track.isFavorite}
                className="hidden sm:flex w-9 h-9 rounded-md items-center justify-center text-[#9CA3AF] hover:text-white shrink-0 cursor-pointer"
              >
                <Heart
                  className="w-4 h-4"
                  style={track.isFavorite ? { color: accentHex, fill: accentHex } : undefined}
                />
              </button>
            </>
          ) : (
            <div className="text-xs text-[#6B7280]">Select a track to start listening</div>
          )}
        </div>

        {/* Center: Transport & Scrubber (Desktop) */}
        <div className="hidden lg:flex flex-col items-center justify-center flex-1 max-w-[540px] gap-1.5">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={onToggleShuffle}
              aria-label="Toggle shuffle"
              aria-pressed={shuffle}
              className="w-8 h-8 rounded-md flex items-center justify-center transition-colors cursor-pointer"
              style={{ color: shuffle ? accentHex : '#9CA3AF' }}
            >
              <Shuffle className="w-4 h-4" />
            </button>

            <button
              type="button"
              onClick={onPrev}
              disabled={!track}
              aria-label="Previous track"
              className="w-8 h-8 rounded-md flex items-center justify-center text-[#D1D5DB] hover:text-white disabled:opacity-40 cursor-pointer"
            >
              <SkipBack className="w-4 h-4 fill-current" />
            </button>

            <button
              type="button"
              onClick={onTogglePlay}
              disabled={!track}
              aria-label={isPlaying ? 'Pause' : 'Play'}
              className="w-9 h-9 rounded-full flex items-center justify-center text-[#0B0C0F] transition-transform active:scale-95 disabled:opacity-40 cursor-pointer"
              style={{ backgroundColor: accentHex }}
            >
              {isPlaying ? (
                <Pause className="w-4 h-4 fill-current" />
              ) : (
                <Play className="w-4 h-4 fill-current ml-0.5" />
              )}
            </button>

            <button
              type="button"
              onClick={onNext}
              disabled={!track}
              aria-label="Next track"
              className="w-8 h-8 rounded-md flex items-center justify-center text-[#D1D5DB] hover:text-white disabled:opacity-40 cursor-pointer"
            >
              <SkipForward className="w-4 h-4 fill-current" />
            </button>

            <button
              type="button"
              onClick={onCycleRepeat}
              aria-label={`Repeat mode: ${repeatMode}`}
              className="w-8 h-8 rounded-md flex items-center justify-center transition-colors cursor-pointer"
              style={{ color: repeatMode !== 'off' ? accentHex : '#9CA3AF' }}
            >
              {repeatMode === 'one' ? (
                <Repeat1 className="w-4 h-4" />
              ) : (
                <Repeat className="w-4 h-4" />
              )}
            </button>
          </div>

          {/* Scrubber Bar with Active Progress Fill */}
          <div className="w-full flex items-center gap-2.5">
            <span className="font-mono-tabular text-[11px] text-[#9CA3AF] w-10 text-right shrink-0">
              {formatTime(currentTime)}
            </span>
            <div className="relative flex-1 flex items-center h-4">
              <div className="pointer-events-none absolute inset-x-0 h-1 rounded-full bg-white/[0.14] overflow-hidden">
                <div
                  className="h-full rounded-full"
                  style={{ width: `${progressPct}%`, backgroundColor: accentHex }}
                />
              </div>
              <input
                type="range"
                min={0}
                max={Math.max(1, safeDuration)}
                step={0.25}
                value={Math.min(currentTime, Math.max(1, safeDuration))}
                disabled={!track}
                onChange={(e) => onSeek(Number(e.target.value))}
                aria-label="Seek playback position"
                className="studio-slider studio-slider-clear relative z-10 w-full h-4"
              />
            </div>
            <span className="font-mono-tabular text-[11px] text-[#9CA3AF] w-10 shrink-0">
              {safeDuration > 0 ? formatTime(safeDuration) : '--:--'}
            </span>
          </div>
        </div>

        {/* Right: Utilities, Drawer Toggles, Volume & Mini-Player */}
        <div className="flex items-center gap-1 sm:gap-1.5 shrink-0">
          {/* Mobile Play */}
          <div className="flex lg:hidden items-center gap-1">
            <button
              type="button"
              onClick={onTogglePlay}
              disabled={!track}
              aria-label={isPlaying ? 'Pause' : 'Play'}
              className="w-9 h-9 rounded-full flex items-center justify-center text-[#0B0C0F] disabled:opacity-40 cursor-pointer"
              style={{ backgroundColor: accentHex }}
            >
              {isPlaying ? (
                <Pause className="w-4 h-4 fill-current" />
              ) : (
                <Play className="w-4 h-4 fill-current ml-0.5" />
              )}
            </button>
            <button
              type="button"
              onClick={onNext}
              disabled={!track}
              aria-label="Next track"
              className="hidden sm:flex w-9 h-9 rounded-md items-center justify-center text-[#D1D5DB] hover:text-white disabled:opacity-40 cursor-pointer"
            >
              <SkipForward className="w-4 h-4" />
            </button>
          </div>

          {sleepActive && (
            <button
              type="button"
              onClick={() => onToggleDrawer('studio')}
              aria-label="Sleep timer active"
              className="hidden xl:flex items-center gap-1.5 px-2.5 h-8 rounded-md bg-white/[0.06] text-xs font-mono-tabular cursor-pointer"
              style={{ color: accentHex }}
            >
              <Moon className="w-3.5 h-3.5" />
              <span>{sleepEndOfTrack ? 'End' : formatTime(sleepRemainingSec ?? 0)}</span>
            </button>
          )}

          {track?.source === 'youtube' && (
            <button
              type="button"
              onClick={onToggleVideo}
              aria-label={showVideo ? 'Hide YouTube video' : 'Show YouTube video'}
              aria-pressed={showVideo}
              className="w-9 h-9 rounded-md flex items-center justify-center transition-colors hover:bg-white/[0.07] cursor-pointer"
              style={{ color: showVideo ? accentHex : '#9CA3AF' }}
            >
              <Video className="w-4 h-4" />
            </button>
          )}

          <button
            type="button"
            onClick={() => onToggleDrawer('lyrics')}
            aria-label="Toggle synced lyrics"
            aria-pressed={activeDrawer === 'lyrics'}
            className="w-9 h-9 rounded-md flex items-center justify-center transition-colors hover:bg-white/[0.07] cursor-pointer"
            style={{ color: activeDrawer === 'lyrics' ? accentHex : '#9CA3AF' }}
          >
            <Mic2 className="w-4 h-4" />
          </button>

          <button
            type="button"
            onClick={() => onToggleDrawer('studio')}
            aria-label="Toggle audio equalizer and sleep timer"
            aria-pressed={activeDrawer === 'studio'}
            className="w-9 h-9 rounded-md flex items-center justify-center transition-colors hover:bg-white/[0.07] cursor-pointer"
            style={{ color: activeDrawer === 'studio' ? accentHex : '#9CA3AF' }}
          >
            <SlidersHorizontal className="w-4 h-4" />
          </button>

          <button
            type="button"
            onClick={() => onToggleDrawer('queue')}
            aria-label="Toggle up next queue"
            aria-pressed={activeDrawer === 'queue'}
            className="w-9 h-9 rounded-md flex items-center justify-center transition-colors hover:bg-white/[0.07] cursor-pointer"
            style={{ color: activeDrawer === 'queue' ? accentHex : '#9CA3AF' }}
          >
            <ListOrdered className="w-4 h-4" />
          </button>

          {/* Volume Control (Desktop) */}
          <div className="hidden xl:flex items-center gap-1.5 pl-2 ml-1 border-l border-white/[0.08]">
            <button
              type="button"
              onClick={onToggleMute}
              aria-label={isMuted || volume === 0 ? 'Unmute audio' : 'Mute audio'}
              className="w-8 h-8 rounded-md flex items-center justify-center text-[#9CA3AF] hover:text-white cursor-pointer"
            >
              {isMuted || volume === 0 ? (
                <VolumeX className="w-4 h-4" />
              ) : (
                <Volume2 className="w-4 h-4" />
              )}
            </button>
            <input
              type="range"
              min={0}
              max={1}
              step={0.02}
              value={isMuted ? 0 : volume}
              onChange={(e) => onVolumeChange(Number(e.target.value))}
              aria-label="Volume"
              className="studio-slider w-20 h-4"
            />
          </div>

          {/* Mini-Player Collapse Button (Desktop) */}
          {track && (
            <button
              type="button"
              onClick={onToggleMiniPlayer}
              aria-label="Switch to floating mini player"
              className="hidden lg:flex w-9 h-9 rounded-md items-center justify-center text-[#9CA3AF] hover:text-white hover:bg-white/[0.07] cursor-pointer"
            >
              <Minimize2 className="w-4 h-4" />
            </button>
          )}
        </div>
      </div>
    </footer>
  );
}
