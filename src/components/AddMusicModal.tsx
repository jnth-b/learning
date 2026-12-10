import { useState } from 'react';
import { FileAudio, Link2, Loader2, Upload, X } from 'lucide-react';
import type { Playlist, Track } from '../types/music';
import { extractDominantAccent, fetchYouTubeOEmbed } from '../utils/externalApis';
import { saveMediaBlob } from '../utils/indexedDb';
import {
  clampAdaptiveAccent,
  getYouTubeThumbnail,
  parseFilenameMetadata,
  parseYouTubeId,
} from '../utils/musicLogic';

interface AddMusicModalProps {
  playlists: Playlist[];
  accentHex: string;
  onClose: () => void;
  onAddTrack: (track: Track, targetPlaylistId?: string) => void;
}

const ACCENT_POOL = ['#E59852', '#6395F2', '#4EC28A', '#E0607E', '#E3B341', '#A78BFA'];

function readAudioDuration(file: File): Promise<number> {
  return new Promise((resolve) => {
    const url = URL.createObjectURL(file);
    const audio = new Audio();
    audio.preload = 'metadata';
    audio.onloadedmetadata = () => {
      const dur = Number.isFinite(audio.duration) ? Math.round(audio.duration) : 0;
      URL.revokeObjectURL(url);
      resolve(dur);
    };
    audio.onerror = () => {
      URL.revokeObjectURL(url);
      resolve(0);
    };
    audio.src = url;
  });
}

export function AddMusicModal({
  playlists,
  accentHex,
  onClose,
  onAddTrack,
}: AddMusicModalProps) {
  const [tab, setTab] = useState<'youtube' | 'local'>('youtube');
  const [targetPlaylistId, setTargetPlaylistId] = useState('');

  // YouTube state
  const [ytUrl, setYtUrl] = useState('');
  const [ytVideoId, setYtVideoId] = useState<string | null>(null);
  const [ytTitle, setYtTitle] = useState('');
  const [ytArtist, setYtArtist] = useState('');
  const [ytAlbum, setYtAlbum] = useState('YouTube');
  const [ytThumb, setYtThumb] = useState('');
  const [ytFetching, setYtFetching] = useState(false);
  const [ytError, setYtError] = useState<string | null>(null);

  // Local audio state
  const [localFile, setLocalFile] = useState<File | null>(null);
  const [localCoverFile, setLocalCoverFile] = useState<File | null>(null);
  const [localTitle, setLocalTitle] = useState('');
  const [localArtist, setLocalArtist] = useState('');
  const [localAlbum, setLocalAlbum] = useState('Local Library');
  const [localFormat, setLocalFormat] = useState('AUDIO');
  const [localDuration, setLocalDuration] = useState(0);
  const [localSaving, setLocalSaving] = useState(false);
  const [localError, setLocalError] = useState<string | null>(null);

  const handleFetchYouTube = async (raw: string) => {
    setYtError(null);
    const id = parseYouTubeId(raw);
    if (!id) {
      setYtVideoId(null);
      setYtError('Enter a valid YouTube or YouTube Music link (or 11-character video ID).');
      return;
    }

    setYtVideoId(id);
    setYtThumb(getYouTubeThumbnail(id));
    setYtFetching(true);

    try {
      const meta = await fetchYouTubeOEmbed(id);
      setYtTitle(meta.title);
      setYtArtist(meta.authorName);
      setYtThumb(meta.thumbnailUrl);
    } catch {
      // Allow manual metadata entry if oEmbed fails or is offline
      if (!ytTitle) setYtTitle(`YouTube Track (${id})`);
      if (!ytArtist) setYtArtist('YouTube');
      setYtError('Metadata auto-fetch unavailable; you can edit title and artist below and still add the track.');
    } finally {
      setYtFetching(false);
    }
  };

  const handleSubmitYouTube = (e: React.FormEvent) => {
    e.preventDefault();
    const id = ytVideoId ?? parseYouTubeId(ytUrl);
    if (!id) {
      setYtError('Paste a valid YouTube URL first.');
      return;
    }
    const title = ytTitle.trim();
    if (!title) {
      setYtError('Track title is required.');
      return;
    }

    const pickAccent = ACCENT_POOL[id.charCodeAt(0) % ACCENT_POOL.length];
    const newTrack: Track = {
      id: `yt-${id}-${Date.now()}`,
      title,
      artist: ytArtist.trim() || 'YouTube',
      album: ytAlbum.trim() || 'YouTube',
      duration: 0,
      source: 'youtube',
      youtubeId: id,
      coverUrl: ytThumb || getYouTubeThumbnail(id),
      accentHex: clampAdaptiveAccent(pickAccent),
      formatLabel: 'YouTube',
      addedAt: Date.now(),
      playCount: 0,
      isFavorite: false,
    };

    onAddTrack(newTrack, targetPlaylistId || undefined);
    onClose();
  };

  const handlePickLocalAudio = async (file: File | null) => {
    setLocalError(null);
    if (!file) return;
    const isAudio =
      file.type.startsWith('audio/') ||
      /\.(mp3|flac|wav|ogg|m4a|aac|opus|webm)$/i.test(file.name);
    if (!isAudio) {
      setLocalError('Please choose an audio file (MP3, FLAC, WAV, OGG, M4A).');
      return;
    }

    setLocalFile(file);
    const parsed = parseFilenameMetadata(file.name);
    setLocalTitle(parsed.title);
    setLocalArtist(parsed.artist);
    setLocalFormat(parsed.formatLabel);
    const dur = await readAudioDuration(file);
    setLocalDuration(dur);
  };

  const handleSubmitLocal = async (e: React.FormEvent) => {
    e.preventDefault();
    setLocalError(null);
    if (!localFile) {
      setLocalError('Select an audio file to import.');
      return;
    }
    const title = localTitle.trim();
    if (!title) {
      setLocalError('Track title is required.');
      return;
    }

    setLocalSaving(true);
    try {
      const trackId = `local-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
      const audioBlobKey = `audio:${trackId}`;
      await saveMediaBlob(audioBlobKey, localFile);

      let coverUrl: string | undefined;
      let coverBlobKey: string | undefined;
      let extractedAccent = ACCENT_POOL[title.length % ACCENT_POOL.length];

      if (localCoverFile) {
        coverBlobKey = `cover:${trackId}`;
        await saveMediaBlob(coverBlobKey, localCoverFile);
        coverUrl = URL.createObjectURL(localCoverFile);
        const sampled = await extractDominantAccent(coverUrl);
        if (sampled) extractedAccent = sampled;
      }

      const newTrack: Track = {
        id: trackId,
        title,
        artist: localArtist.trim() || 'Local Archive',
        album: localAlbum.trim() || 'Local Library',
        duration: localDuration,
        source: 'local',
        audioBlobKey,
        coverUrl,
        coverBlobKey,
        artworkMotif: 'vinyl-slate',
        accentHex: clampAdaptiveAccent(extractedAccent),
        formatLabel: `Local · ${localFormat}`,
        addedAt: Date.now(),
        playCount: 0,
        isFavorite: false,
      };

      onAddTrack(newTrack, targetPlaylistId || undefined);
      onClose();
    } catch {
      setLocalError('Unable to store audio file in browser IndexedDB.');
    } finally {
      setLocalSaving(false);
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="add-music-title"
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/70 backdrop-blur-sm"
    >
      <div className="w-full max-w-lg rounded-2xl bg-[#13151A] border border-white/12 shadow-2xl overflow-hidden">
        {/* Header */}
        <div className="px-6 py-4 flex items-center justify-between border-b border-white/[0.08]">
          <h2 id="add-music-title" className="font-display text-base font-semibold text-white">
            Add music to library
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close add music modal"
            className="w-8 h-8 rounded-md flex items-center justify-center text-[#9CA3AF] hover:text-white hover:bg-white/[0.08] cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Source Tabs */}
        <div className="px-6 pt-4">
          <div
            role="tablist"
            aria-label="Music source type"
            className="grid grid-cols-2 gap-1 p-1 rounded-lg bg-[#0E1014] border border-white/[0.06]"
          >
            <button
              type="button"
              role="tab"
              aria-selected={tab === 'youtube'}
              onClick={() => setTab('youtube')}
              className={`h-9 rounded-md text-xs font-medium flex items-center justify-center gap-2 transition-colors cursor-pointer ${
                tab === 'youtube' ? 'bg-white/[0.12] text-white' : 'text-[#9CA3AF] hover:text-white'
              }`}
            >
              <Link2 className="w-3.5 h-3.5" />
              <span>YouTube Link</span>
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={tab === 'local'}
              onClick={() => setTab('local')}
              className={`h-9 rounded-md text-xs font-medium flex items-center justify-center gap-2 transition-colors cursor-pointer ${
                tab === 'local' ? 'bg-white/[0.12] text-white' : 'text-[#9CA3AF] hover:text-white'
              }`}
            >
              <FileAudio className="w-3.5 h-3.5" />
              <span>Local Audio File</span>
            </button>
          </div>
        </div>

        {/* Form Body */}
        <div className="p-6">
          {tab === 'youtube' ? (
            <form onSubmit={handleSubmitYouTube} className="space-y-4">
              <div className="space-y-1.5">
                <label htmlFor="yt-url-input" className="block text-xs font-medium text-[#D1D5DB]">
                  YouTube or YouTube Music URL
                </label>
                <div className="flex gap-2">
                  <input
                    id="yt-url-input"
                    type="text"
                    value={ytUrl}
                    onChange={(e) => {
                      const val = e.target.value;
                      setYtUrl(val);
                      const parsed = parseYouTubeId(val);
                      if (parsed && parsed !== ytVideoId) {
                        void handleFetchYouTube(val);
                      }
                    }}
                    placeholder="https://music.youtube.com/watch?v=..."
                    className="flex-1 min-w-0 h-10 px-3 rounded-lg bg-[#0E1014] border border-white/12 text-sm text-white placeholder:text-[#6B7280] focus:outline-none focus:border-white/30"
                  />
                  <button
                    type="button"
                    onClick={() => void handleFetchYouTube(ytUrl)}
                    disabled={ytFetching}
                    className="h-10 px-3.5 rounded-lg text-xs font-medium bg-white/[0.08] text-white hover:bg-white/[0.15] shrink-0 cursor-pointer"
                  >
                    {ytFetching ? <Loader2 className="w-4 h-4 animate-spin" /> : 'Lookup'}
                  </button>
                </div>
              </div>

              {ytVideoId && (
                <div className="flex items-center gap-3 p-2.5 rounded-xl bg-[#0E1014] border border-white/[0.08]">
                  <img
                    src={ytThumb || getYouTubeThumbnail(ytVideoId)}
                    alt="YouTube thumbnail preview"
                    referrerPolicy="no-referrer"
                    className="w-16 h-12 rounded-md object-cover shrink-0 bg-black"
                  />
                  <div className="min-w-0 flex-1">
                    <div className="text-xs font-medium text-white truncate">
                      {ytTitle || 'Ready to import'}
                    </div>
                    <div className="font-mono-tabular text-[11px] text-[#9CA3AF]">
                      Video ID: {ytVideoId}
                    </div>
                  </div>
                </div>
              )}

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div className="space-y-1">
                  <label htmlFor="yt-title-input" className="block text-xs text-[#9CA3AF]">
                    Track title
                  </label>
                  <input
                    id="yt-title-input"
                    type="text"
                    value={ytTitle}
                    onChange={(e) => setYtTitle(e.target.value)}
                    placeholder="Song title"
                    className="w-full h-9 px-3 rounded-lg bg-[#0E1014] border border-white/12 text-xs text-white focus:outline-none focus:border-white/30"
                  />
                </div>
                <div className="space-y-1">
                  <label htmlFor="yt-artist-input" className="block text-xs text-[#9CA3AF]">
                    Artist (for synced lyrics)
                  </label>
                  <input
                    id="yt-artist-input"
                    type="text"
                    value={ytArtist}
                    onChange={(e) => setYtArtist(e.target.value)}
                    placeholder="Artist name"
                    className="w-full h-9 px-3 rounded-lg bg-[#0E1014] border border-white/12 text-xs text-white focus:outline-none focus:border-white/30"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div className="space-y-1">
                  <label htmlFor="yt-album-input" className="block text-xs text-[#9CA3AF]">
                    Album / Collection
                  </label>
                  <input
                    id="yt-album-input"
                    type="text"
                    value={ytAlbum}
                    onChange={(e) => setYtAlbum(e.target.value)}
                    className="w-full h-9 px-3 rounded-lg bg-[#0E1014] border border-white/12 text-xs text-white focus:outline-none focus:border-white/30"
                  />
                </div>

                <div className="space-y-1">
                  <label htmlFor="yt-playlist-select" className="block text-xs text-[#9CA3AF]">
                    Add to playlist (optional)
                  </label>
                  <select
                    id="yt-playlist-select"
                    value={targetPlaylistId}
                    onChange={(e) => setTargetPlaylistId(e.target.value)}
                    className="w-full h-9 px-3 rounded-lg bg-[#0E1014] border border-white/12 text-xs text-white focus:outline-none focus:border-white/30"
                  >
                    <option value="">Library only</option>
                    {playlists.map((pl) => (
                      <option key={pl.id} value={pl.id}>
                        {pl.name}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              {ytError && <p className="text-xs text-[#F59E0B]">{ytError}</p>}

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={onClose}
                  className="h-9 px-4 rounded-lg text-xs text-[#9CA3AF] hover:text-white cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="h-9 px-5 rounded-lg text-xs font-medium text-[#0B0C0F] cursor-pointer"
                  style={{ backgroundColor: accentHex }}
                >
                  Add YouTube Track
                </button>
              </div>
            </form>
          ) : (
            <form onSubmit={(e) => void handleSubmitLocal(e)} className="space-y-4">
              {/* Dropzone */}
              <label
                htmlFor="local-audio-input"
                onDragOver={(e) => e.preventDefault()}
                onDrop={(e) => {
                  e.preventDefault();
                  const dropped = e.dataTransfer.files?.[0] ?? null;
                  void handlePickLocalAudio(dropped);
                }}
                className="flex flex-col items-center justify-center gap-2 p-6 rounded-xl border border-dashed border-white/20 bg-[#0E1014] hover:border-white/35 transition-colors cursor-pointer text-center"
              >
                <Upload className="w-5 h-5 text-[#9CA3AF]" />
                <div className="text-xs font-medium text-[#E5E7EB]">
                  {localFile ? localFile.name : 'Choose or drop an audio file'}
                </div>
                <div className="text-[11px] text-[#6B7280]">
                  MP3, FLAC, WAV, OGG, M4A · Stored privately in browser IndexedDB
                </div>
                <input
                  id="local-audio-input"
                  type="file"
                  accept="audio/*,.mp3,.flac,.wav,.ogg,.m4a"
                  onChange={(e) => void handlePickLocalAudio(e.target.files?.[0] ?? null)}
                  className="sr-only"
                />
              </label>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div className="space-y-1">
                  <label htmlFor="local-title-input" className="block text-xs text-[#9CA3AF]">
                    Track title
                  </label>
                  <input
                    id="local-title-input"
                    type="text"
                    value={localTitle}
                    onChange={(e) => setLocalTitle(e.target.value)}
                    placeholder="Song title"
                    className="w-full h-9 px-3 rounded-lg bg-[#0E1014] border border-white/12 text-xs text-white focus:outline-none focus:border-white/30"
                  />
                </div>
                <div className="space-y-1">
                  <label htmlFor="local-artist-input" className="block text-xs text-[#9CA3AF]">
                    Artist
                  </label>
                  <input
                    id="local-artist-input"
                    type="text"
                    value={localArtist}
                    onChange={(e) => setLocalArtist(e.target.value)}
                    placeholder="Artist name"
                    className="w-full h-9 px-3 rounded-lg bg-[#0E1014] border border-white/12 text-xs text-white focus:outline-none focus:border-white/30"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div className="space-y-1">
                  <label htmlFor="local-album-input" className="block text-xs text-[#9CA3AF]">
                    Album
                  </label>
                  <input
                    id="local-album-input"
                    type="text"
                    value={localAlbum}
                    onChange={(e) => setLocalAlbum(e.target.value)}
                    className="w-full h-9 px-3 rounded-lg bg-[#0E1014] border border-white/12 text-xs text-white focus:outline-none focus:border-white/30"
                  />
                </div>
                <div className="space-y-1">
                  <label htmlFor="local-cover-input" className="block text-xs text-[#9CA3AF]">
                    Custom cover image (optional)
                  </label>
                  <input
                    id="local-cover-input"
                    type="file"
                    accept="image/*"
                    onChange={(e) => setLocalCoverFile(e.target.files?.[0] ?? null)}
                    className="w-full text-[11px] text-[#9CA3AF] file:mr-2.5 file:h-9 file:px-3 file:rounded-lg file:border-0 file:bg-white/10 file:text-white file:text-xs file:cursor-pointer"
                  />
                </div>
              </div>

              <div className="space-y-1">
                <label htmlFor="local-playlist-select" className="block text-xs text-[#9CA3AF]">
                  Add to playlist (optional)
                </label>
                <select
                  id="local-playlist-select"
                  value={targetPlaylistId}
                  onChange={(e) => setTargetPlaylistId(e.target.value)}
                  className="w-full h-9 px-3 rounded-lg bg-[#0E1014] border border-white/12 text-xs text-white focus:outline-none focus:border-white/30"
                >
                  <option value="">Library only</option>
                  {playlists.map((pl) => (
                    <option key={pl.id} value={pl.id}>
                      {pl.name}
                    </option>
                  ))}
                </select>
              </div>

              {localError && <p className="text-xs text-[#F87171]">{localError}</p>}

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={onClose}
                  className="h-9 px-4 rounded-lg text-xs text-[#9CA3AF] hover:text-white cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={localSaving}
                  className="h-9 px-5 rounded-lg text-xs font-medium text-[#0B0C0F] inline-flex items-center gap-1.5 disabled:opacity-50 cursor-pointer"
                  style={{ backgroundColor: accentHex }}
                >
                  {localSaving && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                  <span>Import Local File</span>
                </button>
              </div>
            </form>
          )}
        </div>
      </div>
    </div>
  );
}
