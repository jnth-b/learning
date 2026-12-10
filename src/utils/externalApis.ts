import { clampAdaptiveAccent, getYouTubeThumbnail } from './musicLogic';

export interface YouTubeOEmbedResult {
  title: string;
  authorName: string;
  thumbnailUrl: string;
}

/**
 * Fetches YouTube metadata via YouTube's official keyless oEmbed endpoint.
 */
export async function fetchYouTubeOEmbed(videoId: string): Promise<YouTubeOEmbedResult> {
  const watchUrl = `https://www.youtube.com/watch?v=${videoId}`;
  const endpoint = `https://www.youtube.com/oembed?url=${encodeURIComponent(watchUrl)}&format=json`;
  const response = await fetch(endpoint);
  if (!response.ok) {
    throw new Error('Could not fetch YouTube metadata for this link.');
  }
  const data = (await response.json()) as {
    title?: string;
    author_name?: string;
    thumbnail_url?: string;
  };
  return {
    title: data.title?.trim() || 'YouTube Track',
    authorName: data.author_name?.trim() || 'YouTube',
    thumbnailUrl: data.thumbnail_url || getYouTubeThumbnail(videoId),
  };
}

export interface LrclibTrackResult {
  id: number;
  trackName: string;
  artistName: string;
  albumName: string;
  duration: number;
  instrumental: boolean;
  plainLyrics: string | null;
  syncedLyrics: string | null;
}

const LRCLIB_HEADERS = {
  'Lrclib-Client': 'Cadence Studio v1.0 (https://cadence.local)',
};

/**
 * Queries LRCLIB's open CORS-enabled API for synced LRC lyrics (exact get -> fuzzy search fallback).
 */
export async function fetchLrclibLyrics(params: {
  title: string;
  artist: string;
  album?: string;
  duration?: number;
}): Promise<LrclibTrackResult | null> {
  const cleanTitle = params.title
    .replace(/\s*\((official|lyric|audio|music)\s*(video|audio)?\)/gi, '')
    .replace(/\s*\[[^\]]*\]/g, '')
    .trim();
  const cleanArtist = params.artist.replace(/\s*-\s*Topic$/i, '').trim();

  if (!cleanTitle) return null;

  // 1. Try exact match endpoint first when artist is known
  if (cleanArtist && cleanArtist.toLowerCase() !== 'local archive') {
    const query = new URLSearchParams({
      track_name: cleanTitle,
      artist_name: cleanArtist,
    });
    if (params.album && params.album !== 'YouTube' && params.album !== 'Personal Archive') {
      query.set('album_name', params.album);
    }
    if (params.duration && params.duration > 5) {
      query.set('duration', String(Math.round(params.duration)));
    }

    try {
      const exactRes = await fetch(`https://lrclib.net/api/get?${query.toString()}`, {
        headers: LRCLIB_HEADERS,
      });
      if (exactRes.ok) {
        const match = (await exactRes.json()) as LrclibTrackResult;
        if (match.syncedLyrics || match.plainLyrics) {
          return match;
        }
      }
    } catch {
      // Fall through to fuzzy search
    }
  }

  // 2. Fuzzy search fallback
  return searchLrclibTop(`${cleanTitle} ${cleanArtist}`.trim());
}

export async function searchLrclibCandidates(queryText: string): Promise<LrclibTrackResult[]> {
  const q = queryText.trim();
  if (!q) return [];
  const res = await fetch(`https://lrclib.net/api/search?q=${encodeURIComponent(q)}`, {
    headers: LRCLIB_HEADERS,
  });
  if (!res.ok) {
    throw new Error('LRCLIB search request failed.');
  }
  const items = (await res.json()) as LrclibTrackResult[];
  return Array.isArray(items) ? items.slice(0, 8) : [];
}

async function searchLrclibTop(queryText: string): Promise<LrclibTrackResult | null> {
  try {
    const candidates = await searchLrclibCandidates(queryText);
    const withSynced = candidates.find((c) => Boolean(c.syncedLyrics));
    if (withSynced) return withSynced;
    const withPlain = candidates.find((c) => Boolean(c.plainLyrics));
    return withPlain ?? null;
  } catch {
    return null;
  }
}

/**
 * Extracts a tastefully clamped dominant accent color from an image data/blob URL.
 */
export async function extractDominantAccent(imageUrl: string): Promise<string | null> {
  return new Promise((resolve) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.referrerPolicy = 'no-referrer';
    img.onload = () => {
      try {
        const canvas = document.createElement('canvas');
        canvas.width = 24;
        canvas.height = 24;
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          resolve(null);
          return;
        }
        ctx.drawImage(img, 0, 0, 24, 24);
        const { data } = ctx.getImageData(0, 0, 24, 24);
        let rSum = 0;
        let gSum = 0;
        let bSum = 0;
        let weightSum = 0;

        for (let i = 0; i < data.length; i += 4) {
          const r = data[i];
          const g = data[i + 1];
          const b = data[i + 2];
          const max = Math.max(r, g, b);
          const min = Math.min(r, g, b);
          const sat = max === 0 ? 0 : (max - min) / max;
          const weight = 0.25 + sat * 2.2;
          rSum += r * weight;
          gSum += g * weight;
          bSum += b * weight;
          weightSum += weight;
        }

        if (weightSum === 0) {
          resolve(null);
          return;
        }
        const toHex = (n: number) =>
          Math.max(0, Math.min(255, Math.round(n)))
            .toString(16)
            .padStart(2, '0');
        const rawHex = `#${toHex(rSum / weightSum)}${toHex(gSum / weightSum)}${toHex(bSum / weightSum)}`;
        resolve(clampAdaptiveAccent(rawHex));
      } catch {
        resolve(null);
      }
    };
    img.onerror = () => resolve(null);
    img.src = imageUrl;
  });
}
