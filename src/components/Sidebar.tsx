import { useState } from 'react';
import {
  Clock,
  Disc3,
  Download,
  Heart,
  Home,
  Library,
  ListMusic,
  Plus,
} from 'lucide-react';
import type { MainView, Playlist } from '../types/music';

interface SidebarProps {
  activeView: MainView;
  playlists: Playlist[];
  accentHex: string;
  onNavigate: (view: MainView) => void;
  onCreatePlaylist: (name: string) => void;
  onOpenBackup: () => void;
  onOpenAddMusic: () => void;
}

export function Sidebar({
  activeView,
  playlists,
  accentHex,
  onNavigate,
  onCreatePlaylist,
  onOpenBackup,
  onOpenAddMusic,
}: SidebarProps) {
  const [creating, setCreating] = useState(false);
  const [newName, setNewName] = useState('');

  const handleSubmitPlaylist = (e: React.FormEvent) => {
    e.preventDefault();
    const cleaned = newName.trim();
    if (!cleaned) return;
    onCreatePlaylist(cleaned);
    setNewName('');
    setCreating(false);
  };

  const isHome = activeView.kind === 'home';
  const isAllLibrary = activeView.kind === 'library' && activeView.filter !== 'favorites' && activeView.filter !== 'history';
  const isFavorites = activeView.kind === 'library' && activeView.filter === 'favorites';
  const isHistory = activeView.kind === 'library' && activeView.filter === 'history';

  return (
    <>
      {/* Desktop Left Sidebar */}
      <aside className="hidden lg:flex lg:flex-col w-[248px] shrink-0 bg-[#101216] border-r border-white/[0.07] h-full select-none">
        {/* Brand Wordmark */}
        <div className="h-16 px-5 flex items-center gap-2.5 border-b border-white/[0.06]">
          <div
            className="w-7 h-7 rounded-lg flex items-center justify-center shrink-0"
            style={{ backgroundColor: `${accentHex}22`, color: accentHex }}
          >
            <Disc3 className="w-4 h-4" />
          </div>
          <span className="font-display text-base font-semibold tracking-tight text-[#F3F4F6] whitespace-nowrap">
            Cadence
          </span>
        </div>

        {/* Primary Navigation */}
        <nav aria-label="Primary navigation" className="px-3 pt-4 space-y-0.5">
          <button
            type="button"
            onClick={() => onNavigate({ kind: 'home' })}
            className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-colors ${
              isHome
                ? 'bg-white/[0.08] text-white'
                : 'text-[#9CA3AF] hover:text-[#F3F4F6] hover:bg-white/[0.04]'
            }`}
          >
            <Home className="w-4 h-4 shrink-0" style={isHome ? { color: accentHex } : undefined} />
            <span className="whitespace-nowrap">Home</span>
          </button>

          <button
            type="button"
            onClick={() => onNavigate({ kind: 'library', filter: 'all' })}
            className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-colors ${
              isAllLibrary
                ? 'bg-white/[0.08] text-white'
                : 'text-[#9CA3AF] hover:text-[#F3F4F6] hover:bg-white/[0.04]'
            }`}
          >
            <Library
              className="w-4 h-4 shrink-0"
              style={isAllLibrary ? { color: accentHex } : undefined}
            />
            <span className="whitespace-nowrap">Library</span>
          </button>

          <button
            type="button"
            onClick={() => onNavigate({ kind: 'library', filter: 'favorites' })}
            className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-colors ${
              isFavorites
                ? 'bg-white/[0.08] text-white'
                : 'text-[#9CA3AF] hover:text-[#F3F4F6] hover:bg-white/[0.04]'
            }`}
          >
            <Heart
              className="w-4 h-4 shrink-0"
              style={isFavorites ? { color: accentHex } : undefined}
            />
            <span className="whitespace-nowrap">Favorites</span>
          </button>

          <button
            type="button"
            onClick={() => onNavigate({ kind: 'library', filter: 'history' })}
            className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-colors ${
              isHistory
                ? 'bg-white/[0.08] text-white'
                : 'text-[#9CA3AF] hover:text-[#F3F4F6] hover:bg-white/[0.04]'
            }`}
          >
            <Clock
              className="w-4 h-4 shrink-0"
              style={isHistory ? { color: accentHex } : undefined}
            />
            <span className="whitespace-nowrap">History</span>
          </button>
        </nav>

        {/* Playlists Section */}
        <div className="mt-6 px-3 flex-1 min-h-0 flex flex-col">
          <div className="px-3 pb-2 flex items-center justify-between">
            <span className="text-xs font-medium text-[#6B7280]">Playlists</span>
            <button
              type="button"
              onClick={() => setCreating((v) => !v)}
              aria-label="Create new playlist"
              className="w-6 h-6 rounded-md flex items-center justify-center text-[#9CA3AF] hover:text-white hover:bg-white/[0.08] transition-colors"
            >
              <Plus className="w-3.5 h-3.5" />
            </button>
          </div>

          {creating && (
            <form onSubmit={handleSubmitPlaylist} className="px-2 pb-2.5">
              <div className="flex gap-1.5">
                <input
                  type="text"
                  value={newName}
                  onChange={(e) => setNewName(e.target.value)}
                  placeholder="Playlist title"
                  aria-label="New playlist name"
                  autoFocus
                  className="flex-1 min-w-0 px-2.5 py-1.5 text-xs rounded-md bg-[#1B1E25] border border-white/12 text-white placeholder:text-[#6B7280] focus:outline-none focus:border-white/30"
                />
                <button
                  type="submit"
                  className="px-2.5 py-1.5 text-xs font-medium rounded-md bg-white text-[#0B0C0F] hover:bg-white/90 transition-colors shrink-0"
                >
                  Save
                </button>
              </div>
            </form>
          )}

          <div className="flex-1 overflow-y-auto space-y-0.5 pr-1">
            {playlists.length === 0 ? (
              <p className="px-3 py-2 text-xs text-[#6B7280]">No playlists yet.</p>
            ) : (
              playlists.map((playlist) => {
                const active =
                  activeView.kind === 'playlist' && activeView.playlistId === playlist.id;
                return (
                  <button
                    key={playlist.id}
                    type="button"
                    onClick={() => onNavigate({ kind: 'playlist', playlistId: playlist.id })}
                    className={`w-full flex items-center justify-between gap-2 px-3 py-2 rounded-lg text-sm transition-colors text-left ${
                      active
                        ? 'bg-white/[0.08] text-white font-medium'
                        : 'text-[#9CA3AF] hover:text-[#F3F4F6] hover:bg-white/[0.04]'
                    }`}
                  >
                    <span className="flex items-center gap-2.5 min-w-0">
                      <ListMusic
                        className="w-3.5 h-3.5 shrink-0"
                        style={active ? { color: accentHex } : undefined}
                      />
                      <span className="truncate">{playlist.name}</span>
                    </span>
                    <span className="font-mono-tabular text-[11px] text-[#6B7280] shrink-0">
                      {playlist.trackIds.length}
                    </span>
                  </button>
                );
              })
            )}
          </div>
        </div>

        {/* Footer Backup Utility */}
        <div className="p-3 border-t border-white/[0.06]">
          <button
            type="button"
            onClick={onOpenBackup}
            className="w-full flex items-center gap-2.5 px-3 py-2.5 rounded-lg text-xs font-medium text-[#9CA3AF] hover:text-white hover:bg-white/[0.05] transition-colors"
          >
            <Download className="w-4 h-4 shrink-0" />
            <span className="whitespace-nowrap">Backup &amp; Restore JSON</span>
          </button>
        </div>
      </aside>

      {/* Mobile Compact Bottom Navigation Bar (keeps fixed chrome lean) */}
      <nav
        aria-label="Mobile navigation"
        className="lg:hidden fixed bottom-0 left-0 right-0 z-30 h-[52px] bg-[#101216]/95 backdrop-blur-md border-t border-white/[0.08] grid grid-cols-4 items-center px-1"
      >
        <button
          type="button"
          onClick={() => onNavigate({ kind: 'home' })}
          className={`flex flex-col items-center justify-center h-full min-h-[44px] gap-0.5 ${
            isHome ? 'text-white' : 'text-[#9CA3AF]'
          }`}
        >
          <Home className="w-4 h-4" style={isHome ? { color: accentHex } : undefined} />
          <span className="text-[10px] font-medium">Home</span>
        </button>

        <button
          type="button"
          onClick={() => onNavigate({ kind: 'library', filter: 'all' })}
          className={`flex flex-col items-center justify-center h-full min-h-[44px] gap-0.5 ${
            activeView.kind === 'library' ? 'text-white' : 'text-[#9CA3AF]'
          }`}
        >
          <Library
            className="w-4 h-4"
            style={activeView.kind === 'library' ? { color: accentHex } : undefined}
          />
          <span className="text-[10px] font-medium">Library</span>
        </button>

        <button
          type="button"
          onClick={() => {
            if (playlists[0]) {
              onNavigate({ kind: 'playlist', playlistId: playlists[0].id });
            } else {
              onNavigate({ kind: 'library', filter: 'favorites' });
            }
          }}
          className={`flex flex-col items-center justify-center h-full min-h-[44px] gap-0.5 ${
            activeView.kind === 'playlist' ? 'text-white' : 'text-[#9CA3AF]'
          }`}
        >
          <ListMusic
            className="w-4 h-4"
            style={activeView.kind === 'playlist' ? { color: accentHex } : undefined}
          />
          <span className="text-[10px] font-medium">Playlists</span>
        </button>

        <button
          type="button"
          onClick={onOpenAddMusic}
          className="flex flex-col items-center justify-center h-full min-h-[44px] gap-0.5 text-[#9CA3AF] hover:text-white"
        >
          <Plus className="w-4 h-4" />
          <span className="text-[10px] font-medium">Add</span>
        </button>
      </nav>
    </>
  );
}
