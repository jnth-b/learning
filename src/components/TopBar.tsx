import { Disc3, Download, Plus, Search, X } from 'lucide-react';

interface TopBarProps {
  searchQuery: string;
  onSearchChange: (value: string) => void;
  onOpenAddMusic: () => void;
  onOpenBackup: () => void;
  accentHex: string;
}

export function TopBar({
  searchQuery,
  onSearchChange,
  onOpenAddMusic,
  onOpenBackup,
  accentHex,
}: TopBarProps) {
  return (
    <header className="h-[52px] lg:h-16 shrink-0 px-3 sm:px-8 flex items-center justify-between gap-2.5 sm:gap-4 border-b border-white/[0.06] bg-[#0B0C0F]/85 backdrop-blur-md sticky top-0 z-20">
      {/* Mobile Brand Icon */}
      <div className="flex lg:hidden items-center gap-2 shrink-0">
        <div
          className="w-7 h-7 rounded-lg flex items-center justify-center"
          style={{ backgroundColor: `${accentHex}22`, color: accentHex }}
        >
          <Disc3 className="w-4 h-4" />
        </div>
        <span className="hidden sm:inline font-display text-base font-semibold tracking-tight text-[#F3F4F6] whitespace-nowrap">
          Cadence
        </span>
      </div>

      {/* Live Library Search */}
      <div className="relative flex-1 min-w-0 max-w-md">
        <Search className="w-4 h-4 text-[#6B7280] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
        <input
          type="search"
          value={searchQuery}
          onChange={(e) => onSearchChange(e.target.value)}
          placeholder="Search library..."
          aria-label="Search library"
          className="w-full h-9 lg:h-10 pl-9 pr-8 rounded-lg bg-[#13151A] border border-white/[0.08] text-sm text-[#F3F4F6] placeholder:text-[#6B7280] focus:outline-none focus:border-white/25 transition-colors"
        />
        {searchQuery && (
          <button
            type="button"
            onClick={() => onSearchChange('')}
            aria-label="Clear search"
            className="absolute right-2 top-1/2 -translate-y-1/2 w-6 h-6 rounded flex items-center justify-center text-[#9CA3AF] hover:text-white"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        )}
      </div>

      {/* Actions */}
      <div className="flex items-center gap-2 shrink-0">
        <button
          type="button"
          onClick={onOpenBackup}
          aria-label="Backup and restore JSON"
          className="lg:hidden w-9 h-9 rounded-lg flex items-center justify-center text-[#9CA3AF] hover:text-white bg-[#13151A] border border-white/[0.08] cursor-pointer"
        >
          <Download className="w-4 h-4" />
        </button>

        <button
          type="button"
          onClick={onOpenAddMusic}
          aria-label="Add Music"
          className="h-9 lg:h-10 px-3 sm:px-4 rounded-lg text-xs sm:text-sm font-medium text-[#0B0C0F] flex items-center gap-1.5 sm:gap-2 transition-opacity hover:opacity-90 whitespace-nowrap shrink-0 cursor-pointer"
          style={{ backgroundColor: accentHex }}
        >
          <Plus className="w-4 h-4 shrink-0" />
          <span className="hidden sm:inline">Add Music</span>
          <span className="sm:hidden">Add</span>
        </button>
      </div>
    </header>
  );
}
