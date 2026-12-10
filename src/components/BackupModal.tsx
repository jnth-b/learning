import { useState } from 'react';
import { Check, Copy, Download, Upload, X } from 'lucide-react';
import type { LibraryBackupV1, PlayHistoryEntry, Playlist, Track } from '../types/music';
import { serializeBackup, validateAndParseBackup } from '../utils/musicLogic';

interface BackupModalProps {
  tracks: Track[];
  playlists: Playlist[];
  history: PlayHistoryEntry[];
  eq: LibraryBackupV1['eq'];
  accentHex: string;
  onClose: () => void;
  onImportBackup: (data: LibraryBackupV1, mode: 'merge' | 'replace') => void;
}

export function BackupModal({
  tracks,
  playlists,
  history,
  eq,
  accentHex,
  onClose,
  onImportBackup,
}: BackupModalProps) {
  const [copied, setCopied] = useState(false);
  const [rawImport, setRawImport] = useState('');
  const [parsedPreview, setParsedPreview] = useState<LibraryBackupV1 | null>(null);
  const [importError, setImportError] = useState<string | null>(null);

  const localCount = tracks.filter((t) => t.source === 'local').length;
  const ytCount = tracks.filter((t) => t.source === 'youtube').length;

  const buildJsonString = () =>
    JSON.stringify(serializeBackup({ tracks, playlists, history, eq }), null, 2);

  const handleDownloadJson = () => {
    const json = buildJsonString();
    const blob = new Blob([json], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    const dateStamp = new Date().toISOString().slice(0, 10);
    a.href = url;
    a.download = `cadence-backup-${dateStamp}.json`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
  };

  const handleCopyJson = async () => {
    try {
      await navigator.clipboard.writeText(buildJsonString());
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2000);
    } catch {
      // Ignore clipboard permission denials in restricted frames
    }
  };

  const handleValidateText = (text: string) => {
    setRawImport(text);
    setImportError(null);
    setParsedPreview(null);
    if (!text.trim()) return;

    const result = validateAndParseBackup(text);
    if ('data' in result) {
      setParsedPreview(result.data);
    } else {
      setImportError(result.error);
    }
  };

  const handleFileChange = async (file: File | null) => {
    if (!file) return;
    const content = await file.text();
    handleValidateText(content);
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="backup-modal-title"
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/70 backdrop-blur-sm"
    >
      <div className="w-full max-w-lg rounded-2xl bg-[#13151A] border border-white/12 shadow-2xl overflow-hidden">
        {/* Header */}
        <div className="px-6 py-4 flex items-center justify-between border-b border-white/[0.08]">
          <h2 id="backup-modal-title" className="font-display text-base font-semibold text-white">
            Backup &amp; restore library
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close backup modal"
            className="w-8 h-8 rounded-md flex items-center justify-center text-[#9CA3AF] hover:text-white hover:bg-white/[0.08] cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-6 space-y-6 max-h-[80dvh] overflow-y-auto">
          {/* Storage Summary */}
          <div className="space-y-1.5">
            <div className="text-xs text-[#9CA3AF]">
              <span className="font-mono-tabular text-[#F3F4F6]">{tracks.length}</span> tracks{' '}
              <span aria-hidden="true">·</span>{' '}
              <span className="font-mono-tabular text-[#F3F4F6]">{ytCount}</span> YouTube{' '}
              <span aria-hidden="true">·</span>{' '}
              <span className="font-mono-tabular text-[#F3F4F6]">{localCount}</span> local audio{' '}
              <span aria-hidden="true">·</span>{' '}
              <span className="font-mono-tabular text-[#F3F4F6]">{playlists.length}</span> playlists
            </div>
            <p className="text-xs text-[#6B7280] leading-relaxed">
              Your playlists, YouTube links, favorites, custom lyrics, and EQ curves export cleanly
              to portable JSON. Raw local audio files stay safely in this browser&apos;s IndexedDB.
            </p>
          </div>

          {/* Export Section */}
          <div className="space-y-2.5 pt-4 border-t border-white/[0.07]">
            <h3 className="text-xs font-semibold text-[#E5E7EB]">Export backup</h3>
            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                onClick={handleDownloadJson}
                className="h-9 px-4 rounded-lg text-xs font-medium text-[#0B0C0F] inline-flex items-center gap-2 cursor-pointer"
                style={{ backgroundColor: accentHex }}
              >
                <Download className="w-3.5 h-3.5" />
                <span>Download JSON Backup</span>
              </button>
              <button
                type="button"
                onClick={() => void handleCopyJson()}
                className="h-9 px-3.5 rounded-lg text-xs font-medium text-[#E5E7EB] bg-[#1B1E25] border border-white/10 hover:bg-white/10 inline-flex items-center gap-1.5 cursor-pointer"
              >
                {copied ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                <span>{copied ? 'Copied JSON' : 'Copy JSON'}</span>
              </button>
            </div>
          </div>

          {/* Import Section */}
          <div className="space-y-3 pt-4 border-t border-white/[0.07]">
            <div className="flex items-center justify-between">
              <h3 className="text-xs font-semibold text-[#E5E7EB]">Import backup</h3>
              <label
                htmlFor="backup-file-input"
                className="h-7 px-2.5 rounded-md text-xs text-[#D1D5DB] bg-white/[0.08] hover:bg-white/[0.14] inline-flex items-center gap-1.5 cursor-pointer"
              >
                <Upload className="w-3 h-3" />
                <span>Choose .json file</span>
                <input
                  id="backup-file-input"
                  type="file"
                  accept="application/json,.json"
                  onChange={(e) => void handleFileChange(e.target.files?.[0] ?? null)}
                  className="sr-only"
                />
              </label>
            </div>

            <textarea
              rows={5}
              value={rawImport}
              onChange={(e) => handleValidateText(e.target.value)}
              placeholder='Paste Cadence JSON backup here or choose a .json file above...'
              aria-label="Paste JSON backup payload"
              className="w-full p-3 rounded-lg bg-[#0E1014] border border-white/12 font-mono text-[11px] text-[#E5E7EB] placeholder:text-[#6B7280] focus:outline-none focus:border-white/30"
            />

            {importError && <p className="text-xs text-[#F87171]">{importError}</p>}

            {parsedPreview && (
              <div className="rounded-xl bg-[#0E1014] border border-white/12 p-3.5 space-y-3">
                <div className="text-xs text-[#E5E7EB]">
                  Valid Cadence backup ready:{' '}
                  <span className="font-mono-tabular font-semibold">
                    {parsedPreview.tracks.length}
                  </span>{' '}
                  tracks ·{' '}
                  <span className="font-mono-tabular font-semibold">
                    {parsedPreview.playlists.length}
                  </span>{' '}
                  playlists
                </div>
                <div className="flex flex-wrap gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      onImportBackup(parsedPreview, 'merge');
                      onClose();
                    }}
                    className="h-8 px-3.5 rounded-lg text-xs font-medium text-[#0B0C0F] cursor-pointer"
                    style={{ backgroundColor: accentHex }}
                  >
                    Merge with current library
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      onImportBackup(parsedPreview, 'replace');
                      onClose();
                    }}
                    className="h-8 px-3.5 rounded-lg text-xs font-medium text-[#F87171] bg-[#F87171]/10 hover:bg-[#F87171]/20 cursor-pointer"
                  >
                    Replace entire library
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
