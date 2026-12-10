import { useState } from 'react';
import type { ArtworkMotif, Track } from '../types/music';

interface AlbumArtworkProps {
  track?: Pick<Track, 'title' | 'artist' | 'coverUrl' | 'artworkMotif' | 'accentHex'>;
  size?: 'xs' | 'sm' | 'md' | 'lg' | 'xl';
  className?: string;
}

const SIZE_MAP: Record<NonNullable<AlbumArtworkProps['size']>, string> = {
  xs: 'w-9 h-9 rounded-md',
  sm: 'w-11 h-11 rounded-lg',
  md: 'w-14 h-14 rounded-lg',
  lg: 'w-full aspect-square rounded-xl',
  xl: 'w-44 h-44 sm:w-52 sm:h-52 rounded-xl',
};

function StudioSleeveSvg({ motif, accentHex }: { motif: ArtworkMotif; accentHex: string }) {
  switch (motif) {
    case 'amber-tape':
      return (
        <svg viewBox="0 0 200 200" className="w-full h-full" aria-hidden="true">
          <defs>
            <linearGradient id="g-amber" x1="0" y1="0" x2="1" y2="1">
              <stop offset="0%" stopColor="#261B14" />
              <stop offset="55%" stopColor="#17120E" />
              <stop offset="100%" stopColor="#0E0C0B" />
            </linearGradient>
            <radialGradient id="glow-amber" cx="65%" cy="35%" r="60%">
              <stop offset="0%" stopColor="#E59852" stopOpacity="0.45" />
              <stop offset="100%" stopColor="#E59852" stopOpacity="0" />
            </radialGradient>
          </defs>
          <rect width="200" height="200" fill="url(#g-amber)" />
          <rect width="200" height="200" fill="url(#glow-amber)" />
          <circle cx="72" cy="108" r="46" fill="none" stroke="#E59852" strokeOpacity="0.45" strokeWidth="1.5" />
          <circle cx="72" cy="108" r="34" fill="none" stroke="#E59852" strokeOpacity="0.28" strokeWidth="8" />
          <circle cx="72" cy="108" r="10" fill="#E59852" fillOpacity="0.85" />
          <circle cx="146" cy="108" r="24" fill="none" stroke="#F3E2CE" strokeOpacity="0.24" strokeWidth="1.5" />
          <circle cx="146" cy="108" r="7" fill="#F3E2CE" fillOpacity="0.4" />
          <line x1="28" y1="158" x2="172" y2="158" stroke="#E59852" strokeOpacity="0.5" strokeWidth="1.5" />
          <rect x="128" y="42" width="42" height="14" rx="2" fill="#E59852" fillOpacity="0.22" stroke="#E59852" strokeOpacity="0.5" />
        </svg>
      );

    case 'cobalt-drift':
      return (
        <svg viewBox="0 0 200 200" className="w-full h-full" aria-hidden="true">
          <defs>
            <linearGradient id="g-cobalt" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#1B2A4A" />
              <stop offset="60%" stopColor="#10182B" />
              <stop offset="100%" stopColor="#090D16" />
            </linearGradient>
          </defs>
          <rect width="200" height="200" fill="url(#g-cobalt)" />
          <rect x="26" y="24" width="44" height="152" fill="#6395F2" fillOpacity="0.14" />
          <rect x="82" y="46" width="54" height="130" fill="#6395F2" fillOpacity="0.22" />
          <rect x="148" y="68" width="28" height="108" fill="#6395F2" fillOpacity="0.12" />
          <line x1="0" y1="128" x2="200" y2="128" stroke="#93C5FD" strokeOpacity="0.35" strokeWidth="1" />
          <circle cx="109" cy="90" r="28" fill="#6395F2" fillOpacity="0.18" />
          <circle cx="109" cy="90" r="10" fill="#DBEAFE" fillOpacity="0.5" />
        </svg>
      );

    case 'emerald-moss':
      return (
        <svg viewBox="0 0 200 200" className="w-full h-full" aria-hidden="true">
          <defs>
            <linearGradient id="g-emerald" x1="0" y1="0" x2="1" y2="1">
              <stop offset="0%" stopColor="#152B22" />
              <stop offset="60%" stopColor="#0F1D18" />
              <stop offset="100%" stopColor="#09100E" />
            </linearGradient>
          </defs>
          <rect width="200" height="200" fill="url(#g-emerald)" />
          <path d="M20 180 Q 82 110 176 30" fill="none" stroke="#4EC28A" strokeOpacity="0.5" strokeWidth="2" />
          <path d="M40 190 Q 100 128 190 64" fill="none" stroke="#4EC28A" strokeOpacity="0.28" strokeWidth="1.5" />
          <circle cx="112" cy="92" r="52" fill="#4EC28A" fillOpacity="0.12" />
          <line x1="66" y1="0" x2="66" y2="200" stroke="#A7F3D0" strokeOpacity="0.14" strokeWidth="1" />
          <line x1="134" y1="0" x2="134" y2="200" stroke="#A7F3D0" strokeOpacity="0.14" strokeWidth="1" />
          <rect x="28" y="28" width="144" height="144" fill="none" stroke="#4EC28A" strokeOpacity="0.22" strokeWidth="1" />
        </svg>
      );

    case 'crimson-velvet':
      return (
        <svg viewBox="0 0 200 200" className="w-full h-full" aria-hidden="true">
          <defs>
            <radialGradient id="g-crimson" cx="35%" cy="45%" r="70%">
              <stop offset="0%" stopColor="#7C1D35" />
              <stop offset="55%" stopColor="#2A0E17" />
              <stop offset="100%" stopColor="#0E090C" />
            </radialGradient>
          </defs>
          <rect width="200" height="200" fill="url(#g-crimson)" />
          <path d="M-10 130 C 45 90, 90 155, 145 95 C 170 68, 190 78, 210 64" fill="none" stroke="#E0607E" strokeOpacity="0.6" strokeWidth="2.5" />
          <path d="M-10 150 C 55 110, 100 170, 155 115 C 178 92, 192 98, 210 88" fill="none" stroke="#E0607E" strokeOpacity="0.32" strokeWidth="1.5" />
          <circle cx="72" cy="76" r="30" fill="#E0607E" fillOpacity="0.2" />
          <circle cx="72" cy="76" r="6" fill="#FDA4AF" fillOpacity="0.8" />
        </svg>
      );

    case 'ochre-desert':
      return (
        <svg viewBox="0 0 200 200" className="w-full h-full" aria-hidden="true">
          <defs>
            <linearGradient id="g-ochre" x1="0" y1="0" x2="1" y2="1">
              <stop offset="0%" stopColor="#3B2D14" />
              <stop offset="55%" stopColor="#1D170E" />
              <stop offset="100%" stopColor="#0D0B09" />
            </linearGradient>
          </defs>
          <rect width="200" height="200" fill="url(#g-ochre)" />
          <polygon points="0,200 110,60 200,200" fill="#E3B341" fillOpacity="0.16" />
          <polygon points="60,200 152,88 200,152 200,200" fill="#E3B341" fillOpacity="0.24" />
          <rect x="28" y="34" width="66" height="4" fill="#FDE68A" fillOpacity="0.65" />
          <rect x="28" y="48" width="42" height="2" fill="#E3B341" fillOpacity="0.4" />
        </svg>
      );

    case 'violet-dusk':
      return (
        <svg viewBox="0 0 200 200" className="w-full h-full" aria-hidden="true">
          <defs>
            <linearGradient id="g-violet" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#262040" />
              <stop offset="52%" stopColor="#171429" />
              <stop offset="100%" stopColor="#0A0A12" />
            </linearGradient>
          </defs>
          <rect width="200" height="200" fill="url(#g-violet)" />
          <ellipse cx="100" cy="102" rx="74" ry="18" fill="#A78BFA" fillOpacity="0.2" />
          <line x1="16" y1="102" x2="184" y2="102" stroke="#C4B5FD" strokeOpacity="0.55" strokeWidth="1.2" />
          <line x1="36" y1="118" x2="164" y2="118" stroke="#A78BFA" strokeOpacity="0.26" strokeWidth="1" />
          <line x1="56" y1="134" x2="144" y2="134" stroke="#A78BFA" strokeOpacity="0.18" strokeWidth="1" />
          <circle cx="100" cy="64" r="18" fill="#DDD6FE" fillOpacity="0.24" />
        </svg>
      );

    default:
      return (
        <svg viewBox="0 0 200 200" className="w-full h-full" aria-hidden="true">
          <rect width="200" height="200" fill="#171920" />
          <circle cx="100" cy="100" r="68" fill="none" stroke={accentHex} strokeOpacity="0.3" strokeWidth="1.5" />
          <circle cx="100" cy="100" r="46" fill="none" stroke={accentHex} strokeOpacity="0.2" strokeWidth="1" />
          <circle cx="100" cy="100" r="22" fill={accentHex} fillOpacity="0.24" />
          <circle cx="100" cy="100" r="7" fill={accentHex} fillOpacity="0.85" />
        </svg>
      );
  }
}

export function AlbumArtwork({ track, size = 'sm', className = '' }: AlbumArtworkProps) {
  const [imgFailed, setImgFailed] = useState(false);
  const accentHex = track?.accentHex ?? '#E59852';
  const motif = track?.artworkMotif ?? 'vinyl-slate';
  const hasRealImage = Boolean(track?.coverUrl) && !imgFailed;

  return (
    <div
      className={`relative overflow-hidden shrink-0 border border-white/10 bg-[#171920] ${SIZE_MAP[size]} ${className}`}
    >
      {hasRealImage ? (
        <img
          src={track!.coverUrl}
          alt={`${track?.title ?? 'Album'} cover artwork`}
          referrerPolicy="no-referrer"
          onError={() => setImgFailed(true)}
          className="w-full h-full object-cover"
          loading="lazy"
        />
      ) : (
        <StudioSleeveSvg motif={motif} accentHex={accentHex} />
      )}
    </div>
  );
}
