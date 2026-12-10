import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import type {
  DrawerTab,
  EqPreset,
  LibraryBackupV1,
  MainView,
  PlayHistoryEntry,
  Playlist,
  RepeatMode,
  SleepTimerState,
  Track,
} from './types/music';
import { BUILT_IN_EQ_PRESETS, STARTER_PLAYLISTS, STARTER_TRACKS } from './data/starterLibrary';
import { StudioAudioGraph, getStarterAudioUrl } from './utils/audioEngine';
import { deleteMediaBlob, loadMediaBlob } from './utils/indexedDb';
import {
  computeSleepFadeVolume,
  getNextQueueIndex,
  getPrevQueueIndex,
  mergeBackupData,
  reorderList,
} from './utils/musicLogic';
import { Sidebar } from './components/Sidebar';
import { TopBar } from './components/TopBar';
import { HomeView } from './components/HomeView';
import { LibraryView } from './components/LibraryView';
import { PlaylistView } from './components/PlaylistView';
import { PlayerBar } from './components/PlayerBar';
import { StageDrawer } from './components/StageDrawer';
import { YouTubeEngine, type YouTubeEngineHandle } from './components/YouTubeEngine';
import { AddMusicModal } from './components/AddMusicModal';
import { BackupModal } from './components/BackupModal';
import { EditTrackModal } from './components/EditTrackModal';

const STORAGE_KEY = 'cadence_studio_state_v1';

interface PersistedState {
  tracks: Track[];
  playlists: Playlist[];
  history: PlayHistoryEntry[];
  queueIds: string[];
  currentQueueIndex: number;
  volume: number;
  eqEnabled: boolean;
  eqPresetName: string;
  eqGains: [number, number, number, number, number, number];
  customEqPresets: EqPreset[];
}

function loadInitialState(): PersistedState {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as Partial<PersistedState>;
      if (Array.isArray(parsed.tracks) && Array.isArray(parsed.playlists)) {
        return {
          tracks: parsed.tracks,
          playlists: parsed.playlists,
          history: Array.isArray(parsed.history) ? parsed.history : [],
          queueIds:
            Array.isArray(parsed.queueIds) && parsed.queueIds.length > 0
              ? parsed.queueIds
              : parsed.tracks.map((t) => t.id),
          currentQueueIndex:
            typeof parsed.currentQueueIndex === 'number' ? parsed.currentQueueIndex : 0,
          volume: typeof parsed.volume === 'number' ? parsed.volume : 0.82,
          eqEnabled: typeof parsed.eqEnabled === 'boolean' ? parsed.eqEnabled : true,
          eqPresetName: typeof parsed.eqPresetName === 'string' ? parsed.eqPresetName : 'Flat',
          eqGains:
            Array.isArray(parsed.eqGains) && parsed.eqGains.length === 6
              ? (parsed.eqGains as [number, number, number, number, number, number])
              : [0, 0, 0, 0, 0, 0],
          customEqPresets: Array.isArray(parsed.customEqPresets) ? parsed.customEqPresets : [],
        };
      }
    }
  } catch {
    // Fall back to curated starter library
  }

  return {
    tracks: STARTER_TRACKS,
    playlists: STARTER_PLAYLISTS,
    history: [
      { trackId: STARTER_TRACKS[0].id, playedAt: Date.now() - 1800000 },
      { trackId: STARTER_TRACKS[1].id, playedAt: Date.now() - 3600000 },
      { trackId: STARTER_TRACKS[5].id, playedAt: Date.now() - 7200000 },
    ],
    queueIds: STARTER_TRACKS.map((t) => t.id),
    currentQueueIndex: 0,
    volume: 0.82,
    eqEnabled: true,
    eqPresetName: 'Flat',
    eqGains: [0, 0, 0, 0, 0, 0],
    customEqPresets: [],
  };
}

export default function App() {
  const initial = useMemo(() => loadInitialState(), []);

  // Library & Playlist State
  const [tracks, setTracks] = useState<Track[]>(initial.tracks);
  const [playlists, setPlaylists] = useState<Playlist[]>(initial.playlists);
  const [history, setHistory] = useState<PlayHistoryEntry[]>(initial.history);

  // Navigation & Search
  const [activeView, setActiveView] = useState<MainView>({ kind: 'home' });
  const [searchQuery, setSearchQuery] = useState('');

  // Queue & Transport State
  const [queueIds, setQueueIds] = useState<string[]>(initial.queueIds);
  const [currentQueueIndex, setCurrentQueueIndex] = useState<number>(initial.currentQueueIndex);
  const [isPlaying, setIsPlaying] = useState(false);
  const [currentTime, setCurrentTime] = useState(0);
  const [duration, setDuration] = useState(0);
  const [volume, setVolume] = useState(initial.volume);
  const [isMuted, setIsMuted] = useState(false);
  const [playbackRate, setPlaybackRate] = useState(1);
  const [shuffle, setShuffle] = useState(false);
  const [repeatMode, setRepeatMode] = useState<RepeatMode>('off');
  const [showVideo, setShowVideo] = useState(false);
  const [isMiniPlayer, setIsMiniPlayer] = useState(false);
  const [activeDrawer, setActiveDrawer] = useState<DrawerTab>(null);

  // Audio Studio EQ & Sleep Timer
  const [eqEnabled, setEqEnabled] = useState(initial.eqEnabled);
  const [eqPresetName, setEqPresetName] = useState(initial.eqPresetName);
  const [eqGains, setEqGains] = useState<[number, number, number, number, number, number]>(
    initial.eqGains
  );
  const [customEqPresets, setCustomEqPresets] = useState<EqPreset[]>(initial.customEqPresets);
  const [sleepTimer, setSleepTimer] = useState<SleepTimerState>({
    mode: 'off',
    endsAt: null,
    totalSeconds: 0,
  });
  const [sleepRemainingSec, setSleepRemainingSec] = useState<number | null>(null);

  // Modals & Toasts
  const [addMusicOpen, setAddMusicOpen] = useState(false);
  const [backupOpen, setBackupOpen] = useState(false);
  const [editingTrack, setEditingTrack] = useState<Track | null>(null);
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  // Audio Engine Refs
  const audioElRef = useRef<HTMLAudioElement | null>(null);
  const audioGraphRef = useRef<StudioAudioGraph | null>(null);
  const ytEngineRef = useRef<YouTubeEngineHandle | null>(null);
  const activeObjectUrlRef = useRef<string | null>(null);
  const loadedTrackIdRef = useRef<string | null>(null);
  const toastTimerRef = useRef<number | null>(null);

  const showToast = useCallback((msg: string) => {
    setToastMessage(msg);
    if (toastTimerRef.current) window.clearTimeout(toastTimerRef.current);
    toastTimerRef.current = window.setTimeout(() => setToastMessage(null), 3200);
  }, []);

  const trackById = useMemo(() => new Map(tracks.map((t) => [t.id, t])), [tracks]);

  const queueTracks = useMemo(
    () =>
      queueIds
        .map((id) => trackById.get(id))
        .filter((t): t is Track => Boolean(t)),
    [queueIds, trackById]
  );

  const currentTrack =
    currentQueueIndex >= 0 && currentQueueIndex < queueTracks.length
      ? queueTracks[currentQueueIndex]
      : queueTracks[0] ?? null;

  const accentHex = currentTrack?.accentHex ?? '#E59852';

  const allEqPresets = useMemo(
    () => [...BUILT_IN_EQ_PRESETS, ...customEqPresets],
    [customEqPresets]
  );

  // Sync adaptive accent CSS token
  useEffect(() => {
    document.documentElement.style.setProperty('--accent-color', accentHex);
  }, [accentHex]);

  // Hydrate local custom cover blobs from IndexedDB on initial mount
  useEffect(() => {
    let active = true;
    const hydrateCovers = async () => {
      const updates: { id: string; url: string }[] = [];
      for (const track of initial.tracks) {
        if (track.coverBlobKey && (!track.coverUrl || track.coverUrl.startsWith('blob:'))) {
          const blob = await loadMediaBlob(track.coverBlobKey);
          if (blob) {
            updates.push({ id: track.id, url: URL.createObjectURL(blob) });
          }
        }
      }
      if (active && updates.length > 0) {
        const map = new Map(updates.map((u) => [u.id, u.url]));
        setTracks((prev) =>
          prev.map((t) => (map.has(t.id) ? { ...t, coverUrl: map.get(t.id) } : t))
        );
      }
    };
    void hydrateCovers();
    return () => {
      active = false;
    };
  }, [initial.tracks]);

  // Persist metadata & settings to localStorage
  useEffect(() => {
    try {
      const payload: PersistedState = {
        tracks: tracks.map((t) => ({
          ...t,
          coverUrl: t.coverUrl?.startsWith('blob:') ? undefined : t.coverUrl,
        })),
        playlists,
        history: history.slice(0, 200),
        queueIds,
        currentQueueIndex,
        volume,
        eqEnabled,
        eqPresetName,
        eqGains,
        customEqPresets,
      };
      localStorage.setItem(STORAGE_KEY, JSON.stringify(payload));
    } catch {
      // Ignore storage quota warnings
    }
  }, [
    tracks,
    playlists,
    history,
    queueIds,
    currentQueueIndex,
    volume,
    eqEnabled,
    eqPresetName,
    eqGains,
    customEqPresets,
  ]);

  // Initialize StudioAudioGraph singleton
  if (!audioGraphRef.current) {
    audioGraphRef.current = new StudioAudioGraph();
  }

  const recordTrackPlay = useCallback((trackId: string) => {
    setTracks((prev) =>
      prev.map((t) => (t.id === trackId ? { ...t, playCount: t.playCount + 1 } : t))
    );
    setHistory((prev) => [{ trackId, playedAt: Date.now() }, ...prev].slice(0, 200));
  }, []);

  // Load and start playback for a specific track
  const loadTrackForPlayback = useCallback(
    async (track: Track, autoPlay: boolean) => {
      const audio = audioElRef.current;
      loadedTrackIdRef.current = track.id;
      setCurrentTime(0);
      setDuration(track.duration || 0);

      if (activeObjectUrlRef.current) {
        URL.revokeObjectURL(activeObjectUrlRef.current);
        activeObjectUrlRef.current = null;
      }

      if (track.source === 'youtube' && track.youtubeId) {
        if (audio) {
          audio.pause();
          audio.removeAttribute('src');
        }
        if (autoPlay) {
          ytEngineRef.current?.loadAndPlay(track.youtubeId);
          setIsPlaying(true);
          recordTrackPlay(track.id);
        } else {
          setIsPlaying(false);
        }
        return;
      }

      // Local or starter audio via HTML5 Audio + Web Audio 6-band EQ
      ytEngineRef.current?.stop();
      setShowVideo(false);

      if (!audio) return;

      let audioSrc: string | null = null;
      if (track.source === 'starter') {
        audioSrc = getStarterAudioUrl(track.starterSeed ?? 0, track.duration || 48);
      } else if (track.source === 'local' && track.audioBlobKey) {
        const blob = await loadMediaBlob(track.audioBlobKey);
        if (!blob) {
          showToast('Local audio file not found in this browser. Re-import the file to play.');
          setIsPlaying(false);
          return;
        }
        audioSrc = URL.createObjectURL(blob);
        activeObjectUrlRef.current = audioSrc;
      }

      if (!audioSrc) return;

      audio.src = audioSrc;
      audio.playbackRate = playbackRate;
      audio.volume = isMuted ? 0 : volume;
      audio.load();

      if (autoPlay) {
        audioGraphRef.current?.ensureConnected(audio, eqGains, eqEnabled);
        try {
          await audio.play();
          setIsPlaying(true);
          recordTrackPlay(track.id);
        } catch {
          setIsPlaying(false);
        }
      } else {
        setIsPlaying(false);
      }
    },
    [eqEnabled, eqGains, isMuted, playbackRate, recordTrackPlay, showToast, volume]
  );

  // Apply EQ changes live
  useEffect(() => {
    audioGraphRef.current?.updateEq(eqGains, eqEnabled);
  }, [eqGains, eqEnabled]);

  // Apply volume & mute live (accounting for sleep timer fade)
  const effectiveVolume = useMemo(() => {
    if (isMuted) return 0;
    if (sleepTimer.mode === 'duration' && sleepRemainingSec !== null && sleepRemainingSec < 5) {
      return computeSleepFadeVolume(sleepRemainingSec, volume);
    }
    return volume;
  }, [isMuted, sleepRemainingSec, sleepTimer.mode, volume]);

  useEffect(() => {
    if (audioElRef.current) {
      audioElRef.current.volume = effectiveVolume;
    }
    ytEngineRef.current?.setVolume(effectiveVolume, isMuted);
  }, [effectiveVolume, isMuted]);

  // Apply playback rate live
  useEffect(() => {
    if (audioElRef.current) {
      audioElRef.current.playbackRate = playbackRate;
    }
    ytEngineRef.current?.setPlaybackRate(playbackRate);
  }, [playbackRate]);

  // Pause both engines helper
  const pausePlayback = useCallback(() => {
    audioElRef.current?.pause();
    ytEngineRef.current?.pause();
    setIsPlaying(false);
  }, []);

  // Sleep timer ticker
  useEffect(() => {
    if (sleepTimer.mode !== 'duration' || !sleepTimer.endsAt) {
      setSleepRemainingSec(null);
      return;
    }

    const tick = () => {
      const rem = Math.max(0, (sleepTimer.endsAt! - Date.now()) / 1000);
      setSleepRemainingSec(rem);
      if (rem <= 0) {
        pausePlayback();
        setSleepTimer({ mode: 'off', endsAt: null, totalSeconds: 0 });
        setSleepRemainingSec(null);
        showToast('Sleep timer finished. Playback paused.');
      }
    };

    tick();
    const id = window.setInterval(tick, 250);
    return () => window.clearInterval(id);
  }, [pausePlayback, showToast, sleepTimer]);

  // Transport: Next & Previous
  const handleNext = useCallback(
    (fromAutoEnd = false) => {
      if (fromAutoEnd && sleepTimer.mode === 'end-of-track') {
        pausePlayback();
        setSleepTimer({ mode: 'off', endsAt: null, totalSeconds: 0 });
        showToast('Paused at end of track.');
        return;
      }

      const nextIdx = getNextQueueIndex(
        queueTracks.length,
        currentQueueIndex,
        repeatMode,
        shuffle
      );
      if (nextIdx === null) {
        setIsPlaying(false);
        return;
      }
      const target = queueTracks[nextIdx];
      if (!target) return;
      setCurrentQueueIndex(nextIdx);
      void loadTrackForPlayback(target, true);
    },
    [
      currentQueueIndex,
      loadTrackForPlayback,
      pausePlayback,
      queueTracks,
      repeatMode,
      showToast,
      shuffle,
      sleepTimer.mode,
    ]
  );

  const handleSeek = useCallback(
    (seconds: number) => {
      const safe = Math.max(0, seconds);
      setCurrentTime(safe);
      if (currentTrack?.source === 'youtube') {
        ytEngineRef.current?.seekTo(safe);
      } else if (audioElRef.current) {
        audioElRef.current.currentTime = safe;
      }
    },
    [currentTrack?.source]
  );

  const handlePrev = useCallback(() => {
    const decision = getPrevQueueIndex(
      queueTracks.length,
      currentQueueIndex,
      currentTime,
      repeatMode
    );
    if (decision.index < 0) return;
    if (decision.restartCurrent) {
      handleSeek(0);
      return;
    }
    const target = queueTracks[decision.index];
    if (!target) return;
    setCurrentQueueIndex(decision.index);
    void loadTrackForPlayback(target, true);
  }, [currentQueueIndex, currentTime, handleSeek, loadTrackForPlayback, queueTracks, repeatMode]);

  const handleTogglePlay = useCallback(() => {
    if (!currentTrack) return;

    if (isPlaying) {
      pausePlayback();
      return;
    }

    if (loadedTrackIdRef.current !== currentTrack.id) {
      void loadTrackForPlayback(currentTrack, true);
      return;
    }

    if (currentTrack.source === 'youtube') {
      ytEngineRef.current?.play();
      setIsPlaying(true);
    } else if (audioElRef.current) {
      audioGraphRef.current?.ensureConnected(audioElRef.current, eqGains, eqEnabled);
      void audioElRef.current
        .play()
        .then(() => setIsPlaying(true))
        .catch(() => setIsPlaying(false));
    }
  }, [currentTrack, eqEnabled, eqGains, isPlaying, loadTrackForPlayback, pausePlayback]);

  // Global Keyboard Shortcuts (Space, M, ArrowLeft/Right)
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      if (
        target &&
        (target.tagName === 'INPUT' ||
          target.tagName === 'TEXTAREA' ||
          target.tagName === 'SELECT' ||
          target.isContentEditable)
      ) {
        return;
      }
      if (e.code === 'Space') {
        e.preventDefault();
        handleTogglePlay();
      } else if (e.key.toLowerCase() === 'm') {
        setIsMuted((prev) => !prev);
      } else if (e.key === 'ArrowRight') {
        e.preventDefault();
        handleSeek(currentTime + 5);
      } else if (e.key === 'ArrowLeft') {
        e.preventDefault();
        handleSeek(Math.max(0, currentTime - 5));
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [currentTime, handleSeek, handleTogglePlay]);

  // Play track from Home / Library / Playlist
  const handlePlayTrack = useCallback(
    (track: Track, contextIds?: string[]) => {
      if (currentTrack?.id === track.id && loadedTrackIdRef.current === track.id) {
        handleTogglePlay();
        return;
      }
      const nextQueue = contextIds && contextIds.length > 0 ? contextIds : [track.id];
      const idx = Math.max(0, nextQueue.indexOf(track.id));
      setQueueIds(nextQueue);
      setCurrentQueueIndex(idx);
      void loadTrackForPlayback(track, true);
    },
    [currentTrack?.id, handleTogglePlay, loadTrackForPlayback]
  );

  const handlePlayQueue = useCallback(
    (ids: string[], shouldShuffle = false) => {
      if (ids.length === 0) return;
      const list = ids.slice();
      if (shouldShuffle) {
        for (let i = list.length - 1; i > 0; i--) {
          const j = Math.floor(Math.random() * (i + 1));
          [list[i], list[j]] = [list[j], list[i]];
        }
      }
      setShuffle(shouldShuffle);
      setQueueIds(list);
      setCurrentQueueIndex(0);
      const first = trackById.get(list[0]);
      if (first) void loadTrackForPlayback(first, true);
    },
    [loadTrackForPlayback, trackById]
  );

  // Queue mutations
  const handlePlayNext = useCallback(
    (trackId: string) => {
      setQueueIds((prev) => {
        const next = prev.slice();
        const insertAt = Math.min(next.length, Math.max(0, currentQueueIndex + 1));
        next.splice(insertAt, 0, trackId);
        return next;
      });
      showToast('Added to Play Next.');
    },
    [currentQueueIndex, showToast]
  );

  const handleAddToQueue = useCallback(
    (trackId: string) => {
      setQueueIds((prev) => [...prev, trackId]);
      showToast('Added to end of queue.');
    },
    [showToast]
  );

  const handleReorderQueue = useCallback(
    (fromIndex: number, toIndex: number) => {
      setQueueIds((prev) => reorderList(prev, fromIndex, toIndex));
      setCurrentQueueIndex((curr) => {
        if (curr === fromIndex) return toIndex;
        if (fromIndex < curr && toIndex >= curr) return curr - 1;
        if (fromIndex > curr && toIndex <= curr) return curr + 1;
        return curr;
      });
    },
    []
  );

  const handleRemoveQueueIndex = useCallback(
    (idx: number) => {
      setQueueIds((prev) => prev.filter((_, i) => i !== idx));
      setCurrentQueueIndex((curr) => {
        if (idx < curr) return curr - 1;
        if (idx === curr) return Math.max(0, curr - 1);
        return curr;
      });
    },
    []
  );

  const handleClearUpcoming = useCallback(() => {
    setQueueIds((prev) => (currentQueueIndex >= 0 ? prev.slice(0, currentQueueIndex + 1) : []));
    showToast('Cleared upcoming queue.');
  }, [currentQueueIndex, showToast]);

  // Library & Playlist CRUD
  const handleToggleFavorite = useCallback((trackId: string) => {
    setTracks((prev) =>
      prev.map((t) => (t.id === trackId ? { ...t, isFavorite: !t.isFavorite } : t))
    );
  }, []);

  const handleAddTrack = useCallback(
    (track: Track, targetPlaylistId?: string) => {
      setTracks((prev) => [track, ...prev]);
      setQueueIds((prev) => (prev.length === 0 ? [track.id] : prev));
      if (targetPlaylistId) {
        setPlaylists((prev) =>
          prev.map((pl) =>
            pl.id === targetPlaylistId && !pl.trackIds.includes(track.id)
              ? { ...pl, trackIds: [...pl.trackIds, track.id], updatedAt: Date.now() }
              : pl
          )
        );
      }
      showToast(`Added "${track.title}" to your library.`);
    },
    [showToast]
  );

  const handleDeleteTrack = useCallback(
    (trackId: string) => {
      const target = trackById.get(trackId);
      if (target?.audioBlobKey) void deleteMediaBlob(target.audioBlobKey);
      if (target?.coverBlobKey) void deleteMediaBlob(target.coverBlobKey);
      if (currentTrack?.id === trackId) pausePlayback();

      setTracks((prev) => prev.filter((t) => t.id !== trackId));
      setQueueIds((prev) => prev.filter((id) => id !== trackId));
      setPlaylists((prev) =>
        prev.map((pl) => ({
          ...pl,
          trackIds: pl.trackIds.filter((id) => id !== trackId),
        }))
      );
      showToast('Removed track from library.');
    },
    [currentTrack?.id, pausePlayback, showToast, trackById]
  );

  const handleSaveTrackDetails = useCallback(
    (trackId: string, updates: Pick<Track, 'title' | 'artist' | 'album' | 'lrcLyrics'>) => {
      setTracks((prev) => prev.map((t) => (t.id === trackId ? { ...t, ...updates } : t)));
      showToast('Track details updated.');
    },
    [showToast]
  );

  const handleSaveTrackLyrics = useCallback(
    (trackId: string, lrcLyrics: string, plainLyrics?: string) => {
      setTracks((prev) =>
        prev.map((t) =>
          t.id === trackId
            ? {
                ...t,
                lrcLyrics: lrcLyrics || undefined,
                plainLyrics: plainLyrics || t.plainLyrics,
              }
            : t
        )
      );
    },
    []
  );

  const handleCreatePlaylist = useCallback(
    (name: string, initialTrackIds: string[] = []) => {
      const created: Playlist = {
        id: `pl-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        name,
        description: '',
        trackIds: initialTrackIds,
        createdAt: Date.now(),
        updatedAt: Date.now(),
      };
      setPlaylists((prev) => [created, ...prev]);
      setActiveView({ kind: 'playlist', playlistId: created.id });
      showToast(`Created playlist "${name}".`);
    },
    [showToast]
  );

  const handleAddToPlaylist = useCallback(
    (playlistId: string, trackId: string) => {
      setPlaylists((prev) =>
        prev.map((pl) => {
          if (pl.id !== playlistId) return pl;
          if (pl.trackIds.includes(trackId)) return pl;
          return { ...pl, trackIds: [...pl.trackIds, trackId], updatedAt: Date.now() };
        })
      );
      const plName = playlists.find((p) => p.id === playlistId)?.name ?? 'playlist';
      showToast(`Added to ${plName}.`);
    },
    [playlists, showToast]
  );

  const handleRemoveFromPlaylist = useCallback((playlistId: string, trackId: string) => {
    setPlaylists((prev) =>
      prev.map((pl) =>
        pl.id === playlistId
          ? {
              ...pl,
              trackIds: pl.trackIds.filter((id) => id !== trackId),
              updatedAt: Date.now(),
            }
          : pl
      )
    );
  }, []);

  const handleUpdatePlaylist = useCallback(
    (playlistId: string, updates: { name: string; description: string }) => {
      setPlaylists((prev) =>
        prev.map((pl) =>
          pl.id === playlistId ? { ...pl, ...updates, updatedAt: Date.now() } : pl
        )
      );
      showToast('Playlist updated.');
    },
    [showToast]
  );

  const handleDeletePlaylist = useCallback(
    (playlistId: string) => {
      setPlaylists((prev) => prev.filter((pl) => pl.id !== playlistId));
      setActiveView({ kind: 'home' });
      showToast('Playlist deleted.');
    },
    [showToast]
  );

  const handleImportBackup = useCallback(
    (data: LibraryBackupV1, mode: 'merge' | 'replace') => {
      if (mode === 'replace') {
        setTracks(data.tracks);
        setPlaylists(data.playlists);
        setHistory(data.history);
        setQueueIds(data.tracks.map((t) => t.id));
        setCurrentQueueIndex(0);
      } else {
        const merged = mergeBackupData({ tracks, playlists, history }, data);
        setTracks(merged.tracks);
        setPlaylists(merged.playlists);
        setHistory(merged.history);
      }

      setEqEnabled(data.eq.enabled);
      setEqPresetName(data.eq.presetName);
      setEqGains(data.eq.gains);
      setCustomEqPresets(data.eq.customPresets);
      showToast(
        mode === 'replace'
          ? `Restored ${data.tracks.length} tracks from backup.`
          : `Merged backup into your library.`
      );
    },
    [history, playlists, showToast, tracks]
  );

  const activePlaylist =
    activeView.kind === 'playlist'
      ? playlists.find((p) => p.id === activeView.playlistId) ?? null
      : null;

  return (
    <div className="h-[100dvh] w-full flex flex-col bg-[#0B0C0F] text-[#F3F4F6] overflow-hidden">
      {/* Hidden HTML5 Audio element driving Local & Studio Starter tracks */}
      <audio
        ref={audioElRef}
        preload="metadata"
        onTimeUpdate={(e) => {
          const el = e.currentTarget;
          setCurrentTime(el.currentTime);
          if (Number.isFinite(el.duration) && el.duration > 0) {
            setDuration(el.duration);
          }
        }}
        onLoadedMetadata={(e) => {
          const dur = e.currentTarget.duration;
          if (Number.isFinite(dur) && dur > 0) {
            setDuration(dur);
          }
        }}
        onEnded={() => handleNext(true)}
      />

      {/* YouTube IFrame Player API Controller */}
      <YouTubeEngine
        ref={ytEngineRef}
        visible={showVideo && currentTrack?.source === 'youtube'}
        trackTitle={currentTrack?.title}
        onCloseVideo={() => setShowVideo(false)}
        onTimeUpdate={(time, dur) => {
          if (currentTrack?.source !== 'youtube') return;
          setCurrentTime(time);
          setDuration(dur);
          if (currentTrack.duration === 0 && dur > 0) {
            setTracks((prev) =>
              prev.map((t) =>
                t.id === currentTrack.id ? { ...t, duration: Math.round(dur) } : t
              )
            );
          }
        }}
        onPlayingStateChange={(playing) => {
          if (currentTrack?.source === 'youtube') {
            setIsPlaying(playing);
          }
        }}
        onEnded={() => {
          if (currentTrack?.source === 'youtube') {
            handleNext(true);
          }
        }}
        onError={(msg) => showToast(msg)}
      />

      {/* Main Workspace Split */}
      <div className="flex-1 min-h-0 flex overflow-hidden pb-[110px] lg:pb-[84px]">
        <Sidebar
          activeView={activeView}
          playlists={playlists}
          accentHex={accentHex}
          onNavigate={setActiveView}
          onCreatePlaylist={(name) => handleCreatePlaylist(name)}
          onOpenBackup={() => setBackupOpen(true)}
          onOpenAddMusic={() => setAddMusicOpen(true)}
        />

        {/* Center Main Stage with Subtle Adaptive Album-Art Ambient Tinting */}
        <div
          className="flex-1 min-w-0 flex flex-col relative overflow-hidden"
          style={{
            backgroundImage: `radial-gradient(ellipse 80% 42% at 50% 0%, ${accentHex}1F 0%, rgba(11, 12, 15, 0) 72%)`,
            transition: 'background-image 300ms ease',
          }}
        >
          <TopBar
            searchQuery={searchQuery}
            onSearchChange={(q) => {
              setSearchQuery(q);
              if (q.trim() && activeView.kind !== 'library') {
                setActiveView({ kind: 'library', filter: 'all' });
              }
            }}
            onOpenAddMusic={() => setAddMusicOpen(true)}
            onOpenBackup={() => setBackupOpen(true)}
            accentHex={accentHex}
          />

          <main className="flex-1 min-h-0 overflow-y-auto px-4 sm:px-8 py-6">
            <div className="max-w-6xl mx-auto">
              {activeView.kind === 'home' && (
                <HomeView
                  tracks={tracks}
                  playlists={playlists}
                  history={history}
                  currentTrackId={currentTrack?.id ?? null}
                  isPlaying={isPlaying}
                  accentHex={accentHex}
                  onPlayTrack={handlePlayTrack}
                  onPlayQueue={handlePlayQueue}
                  onNavigate={setActiveView}
                  onOpenAddMusic={() => setAddMusicOpen(true)}
                />
              )}

              {activeView.kind === 'library' && (
                <LibraryView
                  tracks={tracks}
                  playlists={playlists}
                  history={history}
                  activeFilter={activeView.filter}
                  searchQuery={searchQuery}
                  currentTrackId={currentTrack?.id ?? null}
                  isPlaying={isPlaying}
                  accentHex={accentHex}
                  onChangeFilter={(filter) => setActiveView({ kind: 'library', filter })}
                  onPlayTrack={handlePlayTrack}
                  onPlayQueue={handlePlayQueue}
                  onToggleFavorite={handleToggleFavorite}
                  onPlayNext={handlePlayNext}
                  onAddToQueue={handleAddToQueue}
                  onAddToPlaylist={handleAddToPlaylist}
                  onEditTrack={setEditingTrack}
                  onDeleteTrack={handleDeleteTrack}
                  onOpenAddMusic={() => setAddMusicOpen(true)}
                />
              )}

              {activeView.kind === 'playlist' && activePlaylist && (
                <PlaylistView
                  playlist={activePlaylist}
                  allTracks={tracks}
                  playlists={playlists}
                  currentTrackId={currentTrack?.id ?? null}
                  isPlaying={isPlaying}
                  accentHex={accentHex}
                  onPlayTrack={handlePlayTrack}
                  onPlayQueue={handlePlayQueue}
                  onToggleFavorite={handleToggleFavorite}
                  onPlayNext={handlePlayNext}
                  onAddToQueue={handleAddToQueue}
                  onAddToPlaylist={handleAddToPlaylist}
                  onRemoveFromPlaylist={handleRemoveFromPlaylist}
                  onUpdatePlaylist={handleUpdatePlaylist}
                  onDeletePlaylist={handleDeletePlaylist}
                  onEditTrack={setEditingTrack}
                />
              )}
            </div>
          </main>
        </div>

        {/* Right Collapsible Stage Drawer (Up Next Queue / LRCLIB Lyrics / Studio EQ & Sleep Timer) */}
        {activeDrawer && (
          <StageDrawer
            activeTab={activeDrawer}
            accentHex={accentHex}
            currentTrack={currentTrack}
            currentTime={currentTime}
            queueTracks={queueTracks}
            currentQueueIndex={currentQueueIndex}
            eqEnabled={eqEnabled}
            eqPresetName={eqPresetName}
            eqGains={eqGains}
            allEqPresets={allEqPresets}
            playbackRate={playbackRate}
            sleepTimer={sleepTimer}
            sleepRemainingSec={sleepRemainingSec}
            onChangeTab={setActiveDrawer}
            onClose={() => setActiveDrawer(null)}
            onSelectQueueIndex={(idx) => {
              const target = queueTracks[idx];
              if (!target) return;
              setCurrentQueueIndex(idx);
              void loadTrackForPlayback(target, true);
            }}
            onReorderQueue={handleReorderQueue}
            onRemoveQueueIndex={handleRemoveQueueIndex}
            onClearUpcoming={handleClearUpcoming}
            onSaveQueueAsPlaylist={(name) =>
              handleCreatePlaylist(
                name,
                queueTracks.map((t) => t.id)
              )
            }
            onSeek={handleSeek}
            onSaveTrackLyrics={handleSaveTrackLyrics}
            onToggleEqEnabled={() => setEqEnabled((prev) => !prev)}
            onSelectEqPreset={(preset) => {
              setEqPresetName(preset.name);
              setEqGains([...preset.gains]);
              setEqEnabled(true);
            }}
            onChangeEqBand={(bandIndex, gain) => {
              setEqPresetName('Custom');
              setEqGains((prev) => {
                const next = [...prev] as [number, number, number, number, number, number];
                next[bandIndex] = gain;
                return next;
              });
            }}
            onSaveCustomEqPreset={(name) => {
              const preset: EqPreset = { name, gains: [...eqGains] };
              setCustomEqPresets((prev) => [
                ...prev.filter((p) => p.name.toLowerCase() !== name.toLowerCase()),
                preset,
              ]);
              setEqPresetName(name);
              showToast(`Saved EQ preset "${name}".`);
            }}
            onChangePlaybackRate={setPlaybackRate}
            onSetSleepTimerMinutes={(minutes) => {
              const totalSeconds = minutes * 60;
              setSleepTimer({
                mode: 'duration',
                endsAt: Date.now() + totalSeconds * 1000,
                totalSeconds,
              });
              showToast(`Sleep timer set for ${minutes} minutes.`);
            }}
            onSetSleepTimerEndOfTrack={() => {
              setSleepTimer({ mode: 'end-of-track', endsAt: null, totalSeconds: 0 });
              showToast('Playback will pause after this track.');
            }}
            onCancelSleepTimer={() => {
              setSleepTimer({ mode: 'off', endsAt: null, totalSeconds: 0 });
              setSleepRemainingSec(null);
              showToast('Sleep timer cancelled.');
            }}
          />
        )}
      </div>

      {/* Persistent Bottom Playback Bar / Floating Mini-Player */}
      <PlayerBar
        track={currentTrack}
        isPlaying={isPlaying}
        currentTime={currentTime}
        duration={duration}
        volume={volume}
        isMuted={isMuted}
        shuffle={shuffle}
        repeatMode={repeatMode}
        activeDrawer={activeDrawer}
        showVideo={showVideo}
        isMiniPlayer={isMiniPlayer}
        sleepRemainingSec={sleepRemainingSec}
        sleepEndOfTrack={sleepTimer.mode === 'end-of-track'}
        accentHex={accentHex}
        onTogglePlay={handleTogglePlay}
        onPrev={handlePrev}
        onNext={() => handleNext(false)}
        onSeek={handleSeek}
        onVolumeChange={(v) => {
          setVolume(v);
          if (v > 0 && isMuted) setIsMuted(false);
        }}
        onToggleMute={() => setIsMuted((prev) => !prev)}
        onToggleShuffle={() => setShuffle((prev) => !prev)}
        onCycleRepeat={() =>
          setRepeatMode((prev) => (prev === 'off' ? 'all' : prev === 'all' ? 'one' : 'off'))
        }
        onToggleFavorite={handleToggleFavorite}
        onToggleDrawer={(tab) => setActiveDrawer((prev) => (prev === tab ? null : tab))}
        onToggleVideo={() => setShowVideo((prev) => !prev)}
        onToggleMiniPlayer={() => setIsMiniPlayer((prev) => !prev)}
      />

      {/* Modals */}
      {addMusicOpen && (
        <AddMusicModal
          playlists={playlists}
          accentHex={accentHex}
          onClose={() => setAddMusicOpen(false)}
          onAddTrack={handleAddTrack}
        />
      )}

      {backupOpen && (
        <BackupModal
          tracks={tracks}
          playlists={playlists}
          history={history}
          eq={{
            enabled: eqEnabled,
            presetName: eqPresetName,
            gains: eqGains,
            customPresets: customEqPresets,
          }}
          accentHex={accentHex}
          onClose={() => setBackupOpen(false)}
          onImportBackup={handleImportBackup}
        />
      )}

      {editingTrack && (
        <EditTrackModal
          track={editingTrack}
          accentHex={accentHex}
          onClose={() => setEditingTrack(null)}
          onSave={handleSaveTrackDetails}
        />
      )}

      {/* Quiet Toast Feedback */}
      {toastMessage && (
        <div
          role="status"
          aria-live="polite"
          className="fixed bottom-24 lg:bottom-24 left-1/2 -translate-x-1/2 z-50 px-4 py-2.5 rounded-lg bg-[#1B1E25] border border-white/15 text-xs font-medium text-white shadow-2xl whitespace-nowrap"
        >
          {toastMessage}
        </div>
      )}
    </div>
  );
}
