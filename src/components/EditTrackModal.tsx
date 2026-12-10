import { useState } from 'react';
import { X } from 'lucide-react';
import type { Track } from '../types/music';

interface EditTrackModalProps {
  track: Track;
  accentHex: string;
  onClose: () => void;
  onSave: (
    trackId: string,
    updates: Pick<Track, 'title' | 'artist' | 'album' | 'lrcLyrics'>
  ) => void;
}

export function EditTrackModal({ track, accentHex, onClose, onSave }: EditTrackModalProps) {
  const [title, setTitle] = useState(track.title);
  const [artist, setArtist] = useState(track.artist);
  const [album, setAlbum] = useState(track.album);
  const [lrcLyrics, setLrcLyrics] = useState(track.lrcLyrics ?? '');
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) {
      setError('Track title cannot be empty.');
      return;
    }
    onSave(track.id, {
      title: title.trim(),
      artist: artist.trim() || 'Unknown Artist',
      album: album.trim() || 'Personal Archive',
      lrcLyrics: lrcLyrics.trim() || undefined,
    });
    onClose();
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="edit-track-title"
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/70 backdrop-blur-sm"
    >
      <div className="w-full max-w-lg rounded-2xl bg-[#13151A] border border-white/12 shadow-2xl overflow-hidden">
        <div className="px-6 py-4 flex items-center justify-between border-b border-white/[0.08]">
          <h2 id="edit-track-title" className="font-display text-base font-semibold text-white">
            Edit track details &amp; lyrics
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close edit track modal"
            className="w-8 h-8 rounded-md flex items-center justify-center text-[#9CA3AF] hover:text-white hover:bg-white/[0.08] cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-4">
          <div className="space-y-1">
            <label htmlFor="edit-title" className="block text-xs text-[#9CA3AF]">
              Title
            </label>
            <input
              id="edit-title"
              type="text"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              className="w-full h-9 px-3 rounded-lg bg-[#0E1014] border border-white/12 text-sm text-white focus:outline-none focus:border-white/30"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div className="space-y-1">
              <label htmlFor="edit-artist" className="block text-xs text-[#9CA3AF]">
                Artist
              </label>
              <input
                id="edit-artist"
                type="text"
                value={artist}
                onChange={(e) => setArtist(e.target.value)}
                className="w-full h-9 px-3 rounded-lg bg-[#0E1014] border border-white/12 text-xs text-white focus:outline-none focus:border-white/30"
              />
            </div>
            <div className="space-y-1">
              <label htmlFor="edit-album" className="block text-xs text-[#9CA3AF]">
                Album
              </label>
              <input
                id="edit-album"
                type="text"
                value={album}
                onChange={(e) => setAlbum(e.target.value)}
                className="w-full h-9 px-3 rounded-lg bg-[#0E1014] border border-white/12 text-xs text-white focus:outline-none focus:border-white/30"
              />
            </div>
          </div>

          <div className="space-y-1">
            <label htmlFor="edit-lrc" className="block text-xs text-[#9CA3AF]">
              Synced .lrc lyrics (optional)
            </label>
            <textarea
              id="edit-lrc"
              rows={6}
              value={lrcLyrics}
              onChange={(e) => setLrcLyrics(e.target.value)}
              placeholder="[00:05.00] First line..."
              className="w-full p-3 rounded-lg bg-[#0E1014] border border-white/12 font-mono text-xs text-[#E5E7EB] focus:outline-none focus:border-white/30"
            />
          </div>

          {error && <p className="text-xs text-[#F87171]">{error}</p>}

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
              Save changes
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
