import { useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowDown,
  ArrowUp,
  GripVertical,
  ListMusic,
  Loader2,
  Moon,
  Pencil,
  Play,
  RotateCcw,
  Save,
  Search,
  Trash2,
  X,
} from 'lucide-react';
import type { DrawerTab, EqPreset, SleepTimerState, Track } from '../types/music';
import { EQ_FREQUENCIES } from '../utils/audioEngine';
import { fetchLrclibLyrics, searchLrclibCandidates, type LrclibTrackResult } from '../utils/externalApis';
import { findActiveLrcIndex, formatTime, parseLrc } from '../utils/musicLogic';
import { AlbumArtwork } from './AlbumArtwork';

interface StageDrawerProps {
  activeTab: Exclude<DrawerTab, null>;
  accentHex: string;
  currentTrack: Track | null;
  currentTime: number;
  queueTracks: Track[];
  currentQueueIndex: number;
  eqEnabled: boolean;
  eqPresetName: string;
  eqGains: [number, number, number, number, number, number];
  allEqPresets: EqPreset[];
  playbackRate: number;
  sleepTimer: SleepTimerState;
  sleepRemainingSec: number | null;
  onChangeTab: (tab: Exclude<DrawerTab, null>) => void;
  onClose: () => void;
  onSelectQueueIndex: (index: number) => void;
  onReorderQueue: (fromIndex: number, toIndex: number) => void;
  onRemoveQueueIndex: (index: number) => void;
  onClearUpcoming: () => void;
  onSaveQueueAsPlaylist: (name: string) => void;
  onSeek: (seconds: number) => void;
  onSaveTrackLyrics: (trackId: string, lrcLyrics: string, plainLyrics?: string) => void;
  onToggleEqEnabled: () => void;
  onSelectEqPreset: (preset: EqPreset) => void;
  onChangeEqBand: (bandIndex: number, gain: number) => void;
  onSaveCustomEqPreset: (name: string) => void;
  onChangePlaybackRate: (rate: number) => void;
  onSetSleepTimerMinutes: (minutes: number) => void;
  onSetSleepTimerEndOfTrack: () => void;
  onCancelSleepTimer: () => void;
}

const PLAYBACK_RATES = [0.75, 1, 1.25, 1.5, 2];

export function StageDrawer({
  activeTab,
  accentHex,
  currentTrack,
  currentTime,
  queueTracks,
  currentQueueIndex,
  eqEnabled,
  eqPresetName,
  eqGains,
  allEqPresets,
  playbackRate,
  sleepTimer,
  sleepRemainingSec,
  onChangeTab,
  onClose,
  onSelectQueueIndex,
  onReorderQueue,
  onRemoveQueueIndex,
  onClearUpcoming,
  onSaveQueueAsPlaylist,
  onSeek,
  onSaveTrackLyrics,
  onToggleEqEnabled,
  onSelectEqPreset,
  onChangeEqBand,
  onSaveCustomEqPreset,
  onChangePlaybackRate,
  onSetSleepTimerMinutes,
  onSetSleepTimerEndOfTrack,
  onCancelSleepTimer,
}: StageDrawerProps) {
  // Queue drag state & save-as-playlist form
  const [dragFromIdx, setDragFromIdx] = useState<number | null>(null);
  const [savingQueue, setSavingQueue] = useState(false);
  const [queuePlaylistName, setQueuePlaylistName] = useState('');

  // Lyrics LRCLIB state
  const [lyricsLoading, setLyricsLoading] = useState(false);
  const [lyricsError, setLyricsError] = useState<string | null>(null);
  const [manualSearch, setManualSearch] = useState('');
  const [searchResults, setSearchResults] = useState<LrclibTrackResult[]>([]);
  const [editingLrc, setEditingLrc] = useState(false);
  const [lrcDraft, setLrcDraft] = useState('');
  const autoFetchedTrackRef = useRef<string | null>(null);
  const activeLineRef = useRef<HTMLButtonElement | null>(null);

  // Studio EQ & Sleep Timer local forms
  const [customPresetName, setCustomPresetName] = useState('');
  const [customMinutes, setCustomMinutes] = useState('20');

  const parsedLines = useMemo(
    () => (currentTrack?.lrcLyrics ? parseLrc(currentTrack.lrcLyrics) : []),
    [currentTrack?.lrcLyrics]
  );

  const activeLineIndex = useMemo(
    () => findActiveLrcIndex(parsedLines, currentTime),
    [parsedLines, currentTime]
  );

  // Auto-scroll active lyric line into view smoothly
  useEffect(() => {
    if (activeTab === 'lyrics' && activeLineIndex >= 0 && activeLineRef.current) {
      activeLineRef.current.scrollIntoView({ behavior: 'smooth', block: 'center' });
    }
  }, [activeLineIndex, activeTab]);

  // Auto-fetch from LRCLIB when opening Lyrics tab for a track without cached lyrics
  useEffect(() => {
    if (activeTab !== 'lyrics' || !currentTrack) return;
    if (currentTrack.lrcLyrics || currentTrack.plainLyrics) return;
    if (autoFetchedTrackRef.current === currentTrack.id) return;

    autoFetchedTrackRef.current = currentTrack.id;
    setLyricsLoading(true);
    setLyricsError(null);

    void fetchLrclibLyrics({
      title: currentTrack.title,
      artist: currentTrack.artist,
      album: currentTrack.album,
      duration: currentTrack.duration,
    })
      .then((res) => {
        if (res && (res.syncedLyrics || res.plainLyrics)) {
          onSaveTrackLyrics(
            currentTrack.id,
            res.syncedLyrics ?? '',
            res.plainLyrics ?? undefined
          );
        } else {
          setLyricsError('No synced lyrics found on LRCLIB for this track.');
        }
      })
      .catch(() => {
        setLyricsError('Could not reach LRCLIB right now. You can paste .lrc lyrics below.');
      })
      .finally(() => setLyricsLoading(false));
  }, [activeTab, currentTrack, onSaveTrackLyrics]);

  const handleManualLrclibSearch = async (e: React.FormEvent) => {
    e.preventDefault();
    const q = manualSearch.trim();
    if (!q) return;
    setLyricsLoading(true);
    setLyricsError(null);
    setSearchResults([]);
    try {
      const results = await searchLrclibCandidates(q);
      setSearchResults(results);
      if (results.length === 0) {
        setLyricsError(`No LRCLIB results for "${q}".`);
      }
    } catch {
      setLyricsError('LRCLIB search failed. Check your connection or paste .lrc manually.');
    } finally {
      setLyricsLoading(false);
    }
  };

  const handleApplyLrclibCandidate = (candidate: LrclibTrackResult) => {
    if (!currentTrack) return;
    onSaveTrackLyrics(
      currentTrack.id,
      candidate.syncedLyrics ?? '',
      candidate.plainLyrics ?? undefined
    );
    setSearchResults([]);
    setLyricsError(null);
  };

  const handleSaveManualLrc = (e: React.FormEvent) => {
    e.preventDefault();
    if (!currentTrack) return;
    onSaveTrackLyrics(currentTrack.id, lrcDraft.trim(), lrcDraft.trim());
    setEditingLrc(false);
  };

  return (
    <aside
      aria-label="Stage studio panel"
      className="fixed inset-x-0 bottom-14 top-16 lg:static lg:inset-auto z-30 lg:w-[368px] shrink-0 bg-[#101216] border-l border-white/[0.08] flex flex-col h-[calc(100dvh-7.5rem)] lg:h-full"
    >
      {/* Top Drawer Tabs */}
      <div className="h-14 px-4 flex items-center justify-between gap-2 border-b border-white/[0.07] shrink-0">
        <div role="tablist" aria-label="Stage panel views" className="flex items-center gap-1">
          {(
            [
              { id: 'queue', label: 'Up Next' },
              { id: 'lyrics', label: 'Lyrics' },
              { id: 'studio', label: 'Studio EQ' },
            ] as const
          ).map((tab) => {
            const active = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => onChangeTab(tab.id)}
                className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-colors whitespace-nowrap cursor-pointer ${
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

        <button
          type="button"
          onClick={onClose}
          aria-label="Close stage panel"
          className="w-8 h-8 rounded-md flex items-center justify-center text-[#9CA3AF] hover:text-white hover:bg-white/[0.08] cursor-pointer"
        >
          <X className="w-4 h-4" />
        </button>
      </div>

      {/* Panel Body */}
      <div className="flex-1 min-h-0 overflow-y-auto p-4">
        {/* ================= QUEUE TAB ================= */}
        {activeTab === 'queue' && (
          <div className="space-y-4">
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs text-[#9CA3AF]">
                {queueTracks.length} {queueTracks.length === 1 ? 'track' : 'tracks'} in queue
              </span>
              <div className="flex items-center gap-1.5">
                {queueTracks.length > 0 && (
                  <button
                    type="button"
                    onClick={() => setSavingQueue((v) => !v)}
                    className="h-7 px-2.5 rounded-md text-xs text-[#D1D5DB] bg-white/[0.06] hover:bg-white/[0.12] inline-flex items-center gap-1.5 whitespace-nowrap cursor-pointer"
                  >
                    <ListMusic className="w-3.5 h-3.5" />
                    <span>Save playlist</span>
                  </button>
                )}
                {queueTracks.length > 1 && (
                  <button
                    type="button"
                    onClick={onClearUpcoming}
                    className="h-7 px-2.5 rounded-md text-xs text-[#9CA3AF] hover:text-white hover:bg-white/[0.08] whitespace-nowrap cursor-pointer"
                  >
                    Clear next
                  </button>
                )}
              </div>
            </div>

            {savingQueue && (
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  const cleaned = queuePlaylistName.trim();
                  if (!cleaned) return;
                  onSaveQueueAsPlaylist(cleaned);
                  setQueuePlaylistName('');
                  setSavingQueue(false);
                }}
                className="flex gap-2 p-2.5 rounded-lg bg-[#161921] border border-white/[0.08]"
              >
                <input
                  type="text"
                  value={queuePlaylistName}
                  onChange={(e) => setQueuePlaylistName(e.target.value)}
                  placeholder="New playlist title"
                  aria-label="Playlist name for queue"
                  autoFocus
                  className="flex-1 min-w-0 px-2.5 py-1.5 rounded bg-[#0F1116] border border-white/12 text-xs text-white focus:outline-none focus:border-white/30"
                />
                <button
                  type="submit"
                  className="px-3 py-1.5 rounded text-xs font-medium text-[#0B0C0F] cursor-pointer"
                  style={{ backgroundColor: accentHex }}
                >
                  Save
                </button>
              </form>
            )}

            {queueTracks.length === 0 ? (
              <p className="text-xs text-[#6B7280] py-8 text-center">
                Queue is empty. Play any track to populate Up Next.
              </p>
            ) : (
              <ul className="space-y-1">
                {queueTracks.map((item, idx) => {
                  const isCurrent = idx === currentQueueIndex;
                  return (
                    <li
                      key={`${item.id}-${idx}`}
                      draggable
                      onDragStart={() => setDragFromIdx(idx)}
                      onDragOver={(e) => e.preventDefault()}
                      onDrop={() => {
                        if (dragFromIdx !== null && dragFromIdx !== idx) {
                          onReorderQueue(dragFromIdx, idx);
                        }
                        setDragFromIdx(null);
                      }}
                      className={`group flex items-center gap-2 p-2 rounded-lg border transition-colors ${
                        isCurrent
                          ? 'bg-white/[0.08] border-white/15'
                          : 'bg-transparent border-transparent hover:bg-white/[0.04]'
                      }`}
                    >
                      <span
                        className="text-[#6B7280] cursor-grab active:cursor-grabbing shrink-0"
                        aria-hidden="true"
                      >
                        <GripVertical className="w-3.5 h-3.5" />
                      </span>

                      <button
                        type="button"
                        onClick={() => onSelectQueueIndex(idx)}
                        className="flex items-center gap-2.5 min-w-0 flex-1 text-left cursor-pointer"
                      >
                        <AlbumArtwork track={item} size="xs" />
                        <div className="min-w-0 flex-1">
                          <div
                            className="text-xs font-medium truncate"
                            style={isCurrent ? { color: accentHex } : undefined}
                          >
                            {item.title}
                          </div>
                          <div className="text-[11px] text-[#9CA3AF] truncate">{item.artist}</div>
                        </div>
                      </button>

                      <div className="flex items-center gap-0.5 shrink-0">
                        <button
                          type="button"
                          disabled={idx === 0}
                          onClick={() => onReorderQueue(idx, idx - 1)}
                          aria-label={`Move ${item.title} up in queue`}
                          className="w-7 h-7 rounded flex items-center justify-center text-[#9CA3AF] hover:text-white hover:bg-white/[0.08] disabled:opacity-25 cursor-pointer"
                        >
                          <ArrowUp className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          disabled={idx === queueTracks.length - 1}
                          onClick={() => onReorderQueue(idx, idx + 1)}
                          aria-label={`Move ${item.title} down in queue`}
                          className="w-7 h-7 rounded flex items-center justify-center text-[#9CA3AF] hover:text-white hover:bg-white/[0.08] disabled:opacity-25 cursor-pointer"
                        >
                          <ArrowDown className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => onRemoveQueueIndex(idx)}
                          aria-label={`Remove ${item.title} from queue`}
                          className="w-7 h-7 rounded flex items-center justify-center text-[#9CA3AF] hover:text-[#F87171] hover:bg-white/[0.08] cursor-pointer"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </li>
                  );
                })}
              </ul>
            )}
          </div>
        )}

        {/* ================= LYRICS TAB ================= */}
        {activeTab === 'lyrics' && (
          <div className="space-y-4">
            {!currentTrack ? (
              <p className="text-xs text-[#6B7280] py-8 text-center">
                Play a track to view synced lyrics.
              </p>
            ) : (
              <>
                <div className="flex items-center justify-between gap-2 pb-3 border-b border-white/[0.07]">
                  <div className="min-w-0">
                    <div className="text-xs font-medium text-[#F3F4F6] truncate">
                      {currentTrack.title}
                    </div>
                    <div className="text-[11px] text-[#9CA3AF] truncate">
                      {currentTrack.artist} · LRCLIB / Local LRC
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      setLrcDraft(currentTrack.lrcLyrics || currentTrack.plainLyrics || '');
                      setEditingLrc((v) => !v);
                    }}
                    className="h-7 px-2.5 rounded-md text-xs text-[#D1D5DB] bg-white/[0.06] hover:bg-white/[0.12] inline-flex items-center gap-1.5 shrink-0 cursor-pointer"
                  >
                    <Pencil className="w-3 h-3" />
                    <span>{editingLrc ? 'View' : 'Edit LRC'}</span>
                  </button>
                </div>

                {editingLrc ? (
                  <form onSubmit={handleSaveManualLrc} className="space-y-3">
                    <label htmlFor="lrc-editor" className="block text-xs text-[#9CA3AF]">
                      Paste timestamped .lrc lyrics (e.g. [00:12.50] Lyric line)
                    </label>
                    <textarea
                      id="lrc-editor"
                      rows={12}
                      value={lrcDraft}
                      onChange={(e) => setLrcDraft(e.target.value)}
                      placeholder="[00:05.00] First line&#10;[00:10.50] Second line"
                      className="w-full p-3 rounded-lg bg-[#161921] border border-white/12 font-mono text-xs text-[#E5E7EB] focus:outline-none focus:border-white/30"
                    />
                    <div className="flex justify-end gap-2">
                      <button
                        type="button"
                        onClick={() => setEditingLrc(false)}
                        className="h-8 px-3 rounded-md text-xs text-[#9CA3AF] hover:text-white cursor-pointer"
                      >
                        Cancel
                      </button>
                      <button
                        type="submit"
                        className="h-8 px-3.5 rounded-md text-xs font-medium text-[#0B0C0F] cursor-pointer"
                        style={{ backgroundColor: accentHex }}
                      >
                        Save lyrics
                      </button>
                    </div>
                  </form>
                ) : (
                  <>
                    {/* Manual LRCLIB Search Bar */}
                    <form onSubmit={handleManualLrclibSearch} className="flex gap-1.5">
                      <div className="relative flex-1">
                        <Search className="w-3.5 h-3.5 text-[#6B7280] absolute left-2.5 top-1/2 -translate-y-1/2" />
                        <input
                          type="text"
                          value={manualSearch}
                          onChange={(e) => setManualSearch(e.target.value)}
                          placeholder="Search LRCLIB manually..."
                          aria-label="Search LRCLIB lyrics"
                          className="w-full h-8 pl-8 pr-2.5 rounded-md bg-[#161921] border border-white/[0.09] text-xs text-white placeholder:text-[#6B7280] focus:outline-none focus:border-white/30"
                        />
                      </div>
                      <button
                        type="submit"
                        className="h-8 px-3 rounded-md text-xs font-medium bg-white/[0.08] text-white hover:bg-white/[0.15] cursor-pointer"
                      >
                        Find
                      </button>
                    </form>

                    {lyricsLoading && (
                      <div className="flex items-center gap-2 py-6 justify-center text-xs text-[#9CA3AF]">
                        <Loader2 className="w-4 h-4 animate-spin" />
                        <span>Searching LRCLIB synced lyrics...</span>
                      </div>
                    )}

                    {searchResults.length > 0 && (
                      <div className="rounded-lg border border-white/10 bg-[#151820] p-2.5 space-y-1.5">
                        <div className="text-[11px] text-[#9CA3AF] px-1">
                          Select a lyrics match
                        </div>
                        {searchResults.map((cand) => (
                          <button
                            key={cand.id}
                            type="button"
                            onClick={() => handleApplyLrclibCandidate(cand)}
                            className="w-full p-2 rounded-md text-left hover:bg-white/[0.06] transition-colors cursor-pointer"
                          >
                            <div className="text-xs font-medium text-white truncate">
                              {cand.trackName}
                            </div>
                            <div className="text-[11px] text-[#9CA3AF] truncate">
                              {cand.artistName} · {cand.syncedLyrics ? 'Synced LRC' : 'Plain text'} ·{' '}
                              <span className="font-mono-tabular">{formatTime(cand.duration)}</span>
                            </div>
                          </button>
                        ))}
                      </div>
                    )}

                    {lyricsError && !lyricsLoading && parsedLines.length === 0 && (
                      <p className="text-xs text-[#9CA3AF] py-3">{lyricsError}</p>
                    )}

                    {/* Synced LRC Display */}
                    {parsedLines.length > 0 ? (
                      <div className="space-y-1.5 py-2">
                        <p className="text-[11px] text-[#6B7280] pb-1">
                          Click any line to seek playback
                        </p>
                        {parsedLines.map((line, i) => {
                          const isActive = i === activeLineIndex;
                          const isPast = activeLineIndex >= 0 && i < activeLineIndex;
                          return (
                            <button
                              key={`${line.time}-${i}`}
                              ref={isActive ? activeLineRef : undefined}
                              type="button"
                              onClick={() => onSeek(line.time)}
                              className={`w-full text-left px-2.5 py-2 rounded-lg transition-all flex items-baseline gap-3 cursor-pointer ${
                                isActive
                                  ? 'bg-white/[0.07] text-white font-medium text-[15px]'
                                  : isPast
                                    ? 'text-[#6B7280] hover:text-[#D1D5DB] text-sm'
                                    : 'text-[#9CA3AF] hover:text-white text-sm'
                              }`}
                            >
                              <span
                                className="font-mono-tabular text-[11px] shrink-0"
                                style={isActive ? { color: accentHex } : { color: '#4B5563' }}
                              >
                                {formatTime(line.time)}
                              </span>
                              <span className="leading-relaxed">{line.text}</span>
                            </button>
                          );
                        })}
                      </div>
                    ) : currentTrack.plainLyrics ? (
                      <pre className="whitespace-pre-wrap font-sans text-sm text-[#D1D5DB] leading-relaxed py-2">
                        {currentTrack.plainLyrics}
                      </pre>
                    ) : null}
                  </>
                )}
              </>
            )}
          </div>
        )}

        {/* ================= STUDIO EQ & SLEEP TIMER TAB ================= */}
        {activeTab === 'studio' && (
          <div className="space-y-7">
            {/* 6-Band Graphic Equalizer */}
            <section className="space-y-4">
              <div className="flex items-center justify-between">
                <div>
                  <h2 className="text-sm font-semibold text-[#F3F4F6]">6-Band Graphic EQ</h2>
                  <p className="text-[11px] text-[#9CA3AF]">
                    Preset: {eqPresetName}
                  </p>
                </div>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() =>
                      onSelectEqPreset({ name: 'Flat', gains: [0, 0, 0, 0, 0, 0] })
                    }
                    aria-label="Reset equalizer to flat"
                    className="w-8 h-8 rounded-md flex items-center justify-center text-[#9CA3AF] hover:text-white hover:bg-white/[0.08] cursor-pointer"
                  >
                    <RotateCcw className="w-3.5 h-3.5" />
                  </button>
                  <button
                    type="button"
                    role="switch"
                    aria-checked={eqEnabled}
                    onClick={onToggleEqEnabled}
                    className={`h-7 px-3 rounded-md text-xs font-medium transition-colors cursor-pointer ${
                      eqEnabled
                        ? 'text-[#0B0C0F]'
                        : 'bg-white/[0.08] text-[#9CA3AF]'
                    }`}
                    style={eqEnabled ? { backgroundColor: accentHex } : undefined}
                  >
                    {eqEnabled ? 'Active' : 'Bypassed'}
                  </button>
                </div>
              </div>

              {currentTrack?.source === 'youtube' && (
                <p className="text-xs text-[#D1D5DB] bg-[#161921] border border-white/[0.08] rounded-lg p-3 leading-relaxed">
                  YouTube embed playback is active. Browser cross-origin rules restrict Web Audio EQ
                  to local and studio tracks; playback speed and sleep timer still control YouTube.
                </p>
              )}

              {/* Presets Grid */}
              <div className="flex flex-wrap gap-1.5">
                {allEqPresets.map((preset) => {
                  const active = eqPresetName === preset.name;
                  return (
                    <button
                      key={preset.name}
                      type="button"
                      onClick={() => onSelectEqPreset(preset)}
                      className={`px-2.5 py-1.5 rounded-md text-xs font-medium transition-colors cursor-pointer ${
                        active
                          ? 'bg-white/[0.15] text-white'
                          : 'bg-[#161921] text-[#9CA3AF] hover:text-white hover:bg-white/[0.08]'
                      }`}
                    >
                      {preset.name}
                    </button>
                  );
                })}
              </div>

              {/* 6 Frequency Band Sliders */}
              <div className="space-y-3 pt-1">
                {EQ_FREQUENCIES.map((band, idx) => {
                  const gain = eqGains[idx] ?? 0;
                  return (
                    <div key={band.freq} className="grid grid-cols-[52px_1fr_64px] items-center gap-3">
                      <label
                        htmlFor={`eq-band-${band.freq}`}
                        className="font-mono-tabular text-[11px] text-[#9CA3AF] whitespace-nowrap"
                      >
                        {band.label}
                      </label>
                      <input
                        id={`eq-band-${band.freq}`}
                        type="range"
                        min={-12}
                        max={12}
                        step={0.5}
                        value={gain}
                        disabled={!eqEnabled}
                        onChange={(e) => onChangeEqBand(idx, Number(e.target.value))}
                        className="studio-slider w-full disabled:opacity-40"
                        style={{ accentColor: accentHex }}
                      />
                      <span className="font-mono-tabular text-[11px] text-right text-[#E5E7EB] whitespace-nowrap">
                        {gain > 0 ? `+${gain.toFixed(1)}` : gain.toFixed(1)} dB
                      </span>
                    </div>
                  );
                })}
              </div>

              {/* Save Custom Curve */}
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  const cleaned = customPresetName.trim();
                  if (!cleaned) return;
                  onSaveCustomEqPreset(cleaned);
                  setCustomPresetName('');
                }}
                className="flex gap-1.5 pt-1"
              >
                <input
                  type="text"
                  value={customPresetName}
                  onChange={(e) => setCustomPresetName(e.target.value)}
                  placeholder="Save curve as preset..."
                  aria-label="Custom EQ preset name"
                  className="flex-1 min-w-0 h-8 px-2.5 rounded-md bg-[#161921] border border-white/[0.09] text-xs text-white placeholder:text-[#6B7280] focus:outline-none focus:border-white/30"
                />
                <button
                  type="submit"
                  className="h-8 px-3 rounded-md text-xs font-medium bg-white/[0.08] text-white hover:bg-white/[0.15] inline-flex items-center gap-1 cursor-pointer"
                >
                  <Save className="w-3.5 h-3.5" />
                  <span>Save</span>
                </button>
              </form>
            </section>

            {/* Playback Speed */}
            <section className="space-y-2.5 pt-5 border-t border-white/[0.07]">
              <div className="flex items-center justify-between">
                <h3 className="text-sm font-semibold text-[#F3F4F6]">Playback Speed</h3>
                <span className="font-mono-tabular text-xs text-[#9CA3AF]">
                  {playbackRate.toFixed(2)}x
                </span>
              </div>
              <div className="grid grid-cols-5 gap-1.5">
                {PLAYBACK_RATES.map((rate) => {
                  const active = playbackRate === rate;
                  return (
                    <button
                      key={rate}
                      type="button"
                      onClick={() => onChangePlaybackRate(rate)}
                      className={`h-8 rounded-md font-mono-tabular text-xs font-medium transition-colors cursor-pointer ${
                        active
                          ? 'text-[#0B0C0F]'
                          : 'bg-[#161921] text-[#9CA3AF] hover:text-white hover:bg-white/[0.08]'
                      }`}
                      style={active ? { backgroundColor: accentHex } : undefined}
                    >
                      {rate}x
                    </button>
                  );
                })}
              </div>
            </section>

            {/* Sleep Timer */}
            <section className="space-y-3 pt-5 border-t border-white/[0.07]">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <Moon className="w-4 h-4 text-[#9CA3AF]" />
                  <h3 className="text-sm font-semibold text-[#F3F4F6]">Sleep Timer</h3>
                </div>
                {sleepTimer.mode !== 'off' && (
                  <button
                    type="button"
                    onClick={onCancelSleepTimer}
                    className="text-xs text-[#F87171] hover:underline cursor-pointer"
                  >
                    Cancel timer
                  </button>
                )}
              </div>

              {sleepTimer.mode !== 'off' && (
                <div className="rounded-lg bg-[#161921] border border-white/10 p-3 flex items-center justify-between">
                  <span className="text-xs text-[#D1D5DB]">
                    {sleepTimer.mode === 'end-of-track'
                      ? 'Pausing after current track'
                      : 'Gentle fade-out in'}
                  </span>
                  <span
                    className="font-mono-tabular text-sm font-semibold"
                    style={{ color: accentHex }}
                  >
                    {sleepTimer.mode === 'end-of-track'
                      ? 'End of track'
                      : formatTime(sleepRemainingSec ?? 0)}
                  </span>
                </div>
              )}

              <div className="grid grid-cols-3 gap-1.5">
                {[15, 30, 45, 60].map((mins) => (
                  <button
                    key={mins}
                    type="button"
                    onClick={() => onSetSleepTimerMinutes(mins)}
                    className="h-8 rounded-md bg-[#161921] hover:bg-white/[0.1] text-xs font-mono-tabular text-[#D1D5DB] transition-colors cursor-pointer"
                  >
                    {mins} min
                  </button>
                ))}
                <button
                  type="button"
                  onClick={onSetSleepTimerEndOfTrack}
                  className="col-span-2 h-8 rounded-md bg-[#161921] hover:bg-white/[0.1] text-xs text-[#D1D5DB] transition-colors cursor-pointer"
                >
                  End of current track
                </button>
              </div>

              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  const mins = parseInt(customMinutes, 10);
                  if (!Number.isFinite(mins) || mins < 1 || mins > 480) return;
                  onSetSleepTimerMinutes(mins);
                }}
                className="flex gap-1.5"
              >
                <input
                  type="number"
                  min={1}
                  max={480}
                  value={customMinutes}
                  onChange={(e) => setCustomMinutes(e.target.value)}
                  aria-label="Custom sleep timer minutes"
                  className="w-24 h-8 px-2.5 rounded-md bg-[#161921] border border-white/[0.09] font-mono-tabular text-xs text-white focus:outline-none focus:border-white/30"
                />
                <button
                  type="submit"
                  className="flex-1 h-8 px-3 rounded-md text-xs font-medium bg-white/[0.08] text-white hover:bg-white/[0.15] inline-flex items-center justify-center gap-1.5 cursor-pointer"
                >
                  <Play className="w-3 h-3" />
                  <span>Start custom timer (min)</span>
                </button>
              </form>
            </section>
          </div>
        )}
      </div>
    </aside>
  );
}
