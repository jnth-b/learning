import { useEffect, useImperativeHandle, useRef, forwardRef } from 'react';
import { X } from 'lucide-react';

interface YTPlayerInstance {
  loadVideoById: (videoId: string) => void;
  cueVideoById: (videoId: string) => void;
  playVideo: () => void;
  pauseVideo: () => void;
  stopVideo: () => void;
  seekTo: (seconds: number, allowSeekAhead: boolean) => void;
  setVolume: (volume: number) => void;
  mute: () => void;
  unMute: () => void;
  setPlaybackRate: (rate: number) => void;
  getCurrentTime: () => number;
  getDuration: () => number;
  getPlayerState: () => number;
  destroy: () => void;
}

declare global {
  interface Window {
    YT?: {
      Player: new (
        element: HTMLElement,
        config: {
          height?: string | number;
          width?: string | number;
          videoId?: string;
          playerVars?: Record<string, number | string>;
          events?: {
            onReady?: () => void;
            onStateChange?: (event: { data: number }) => void;
            onError?: (event: { data: number }) => void;
          };
        }
      ) => YTPlayerInstance;
      PlayerState?: {
        ENDED: number;
        PLAYING: number;
        PAUSED: number;
        BUFFERING: number;
        CUED: number;
      };
    };
    onYouTubeIframeAPIReady?: () => void;
  }
}

export interface YouTubeEngineHandle {
  loadAndPlay: (videoId: string) => void;
  play: () => void;
  pause: () => void;
  stop: () => void;
  seekTo: (seconds: number) => void;
  setVolume: (vol01: number, muted: boolean) => void;
  setPlaybackRate: (rate: number) => void;
}

interface YouTubeEngineProps {
  visible: boolean;
  trackTitle?: string;
  onCloseVideo: () => void;
  onTimeUpdate: (currentTime: number, duration: number) => void;
  onPlayingStateChange: (isPlaying: boolean) => void;
  onEnded: () => void;
  onError: (message: string) => void;
}

let ytApiPromise: Promise<void> | null = null;

function ensureYouTubeIframeApi(): Promise<void> {
  if (typeof window === 'undefined') return Promise.resolve();
  if (window.YT && window.YT.Player) return Promise.resolve();
  if (ytApiPromise) return ytApiPromise;

  ytApiPromise = new Promise<void>((resolve) => {
    const prevCallback = window.onYouTubeIframeAPIReady;
    window.onYouTubeIframeAPIReady = () => {
      prevCallback?.();
      resolve();
    };
    const existing = document.querySelector('script[src="https://www.youtube.com/iframe_api"]');
    if (!existing) {
      const script = document.createElement('script');
      script.src = 'https://www.youtube.com/iframe_api';
      script.async = true;
      document.head.appendChild(script);
    }
  });
  return ytApiPromise;
}

export const YouTubeEngine = forwardRef<YouTubeEngineHandle, YouTubeEngineProps>(
  function YouTubeEngine(
    { visible, trackTitle, onCloseVideo, onTimeUpdate, onPlayingStateChange, onEnded, onError },
    ref
  ) {
    const mountRef = useRef<HTMLDivElement | null>(null);
    const playerRef = useRef<YTPlayerInstance | null>(null);
    const readyRef = useRef(false);
    const pendingVideoIdRef = useRef<string | null>(null);
    const pendingVolumeRef = useRef<{ vol: number; muted: boolean }>({ vol: 0.85, muted: false });
    const pendingRateRef = useRef<number>(1);

    const callbacksRef = useRef({
      onTimeUpdate,
      onPlayingStateChange,
      onEnded,
      onError,
    });
    callbacksRef.current = { onTimeUpdate, onPlayingStateChange, onEnded, onError };

    const initPlayerIfNeeded = async () => {
      if (playerRef.current || !mountRef.current) return;
      await ensureYouTubeIframeApi();
      if (playerRef.current || !mountRef.current || !window.YT?.Player) return;

      playerRef.current = new window.YT.Player(mountRef.current, {
        width: '100%',
        height: '100%',
        playerVars: {
          autoplay: 0,
          controls: 1,
          modestbranding: 1,
          rel: 0,
          playsinline: 1,
          origin: window.location.origin,
        },
        events: {
          onReady: () => {
            readyRef.current = true;
            const p = playerRef.current;
            if (!p) return;
            p.setVolume(Math.round(pendingVolumeRef.current.vol * 100));
            if (pendingVolumeRef.current.muted) p.mute();
            else p.unMute();
            p.setPlaybackRate(pendingRateRef.current);
            if (pendingVideoIdRef.current) {
              const id = pendingVideoIdRef.current;
              pendingVideoIdRef.current = null;
              p.loadVideoById(id);
            }
          },
          onStateChange: (ev) => {
            const state = ev.data;
            if (state === 1) {
              callbacksRef.current.onPlayingStateChange(true);
            } else if (state === 2) {
              callbacksRef.current.onPlayingStateChange(false);
            } else if (state === 0) {
              callbacksRef.current.onPlayingStateChange(false);
              callbacksRef.current.onEnded();
            }
          },
          onError: (ev) => {
            const code = ev.data;
            const reason =
              code === 101 || code === 150
                ? 'This YouTube track disables external embed playback.'
                : 'Unable to stream this YouTube track right now.';
            callbacksRef.current.onPlayingStateChange(false);
            callbacksRef.current.onError(reason);
          },
        },
      });
    };

    useEffect(() => {
      const interval = window.setInterval(() => {
        const p = playerRef.current;
        if (!p || !readyRef.current) return;
        try {
          const state = p.getPlayerState();
          if (state === 1 || state === 2 || state === 3) {
            const current = p.getCurrentTime() || 0;
            const duration = p.getDuration() || 0;
            if (duration > 0) {
              callbacksRef.current.onTimeUpdate(current, duration);
            }
          }
        } catch {
          // Ignore transient iframe read errors
        }
      }, 250);
      return () => window.clearInterval(interval);
    }, []);

    useEffect(() => {
      return () => {
        try {
          playerRef.current?.destroy();
        } catch {
          // Ignore teardown errors
        }
        playerRef.current = null;
        readyRef.current = false;
      };
    }, []);

    useImperativeHandle(ref, () => ({
      loadAndPlay: (videoId: string) => {
        if (!playerRef.current) {
          pendingVideoIdRef.current = videoId;
          void initPlayerIfNeeded();
          return;
        }
        if (!readyRef.current) {
          pendingVideoIdRef.current = videoId;
          return;
        }
        playerRef.current.loadVideoById(videoId);
      },
      play: () => {
        if (readyRef.current) playerRef.current?.playVideo();
      },
      pause: () => {
        if (readyRef.current) playerRef.current?.pauseVideo();
      },
      stop: () => {
        if (readyRef.current) playerRef.current?.stopVideo();
      },
      seekTo: (seconds: number) => {
        if (readyRef.current) playerRef.current?.seekTo(seconds, true);
      },
      setVolume: (vol01: number, muted: boolean) => {
        pendingVolumeRef.current = { vol: vol01, muted };
        if (!readyRef.current || !playerRef.current) return;
        playerRef.current.setVolume(Math.round(Math.max(0, Math.min(1, vol01)) * 100));
        if (muted) playerRef.current.mute();
        else playerRef.current.unMute();
      },
      setPlaybackRate: (rate: number) => {
        pendingRateRef.current = rate;
        if (readyRef.current) playerRef.current?.setPlaybackRate(rate);
      },
    }));

    return (
      <div
        className={
          visible
            ? 'fixed bottom-24 right-5 z-40 w-[340px] sm:w-[400px] rounded-xl overflow-hidden bg-[#13151A] border border-white/12 shadow-2xl transition-opacity duration-200'
            : 'fixed -left-[9999px] top-0 w-[320px] h-[180px] opacity-0 pointer-events-none'
        }
        aria-hidden={!visible}
      >
        {visible && (
          <div className="flex items-center justify-between px-3.5 py-2.5 border-b border-white/8 bg-[#13151A]">
            <span className="text-xs font-medium text-[#D1D5DB] truncate pr-3">
              {trackTitle || 'YouTube Video'}
            </span>
            <button
              type="button"
              onClick={onCloseVideo}
              aria-label="Hide YouTube video"
              className="w-7 h-7 rounded-md flex items-center justify-center text-[#9CA3AF] hover:text-white hover:bg-white/8 transition-colors"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        )}
        <div className="aspect-video w-full bg-black">
          <div ref={mountRef} className="w-full h-full" />
        </div>
      </div>
    );
  }
);
