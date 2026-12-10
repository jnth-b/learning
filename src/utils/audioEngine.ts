/**
 * Web Audio API 6-band graphic equalizer engine + procedural studio WAV generator
 * for starter tracks so playback, EQ shaping, scrubbing, and sleep fade-out work
 * immediately out-of-the-box with real playable audio.
 */

export const EQ_FREQUENCIES: readonly { freq: number; label: string }[] = [
  { freq: 60, label: '60 Hz' },
  { freq: 170, label: '170 Hz' },
  { freq: 350, label: '350 Hz' },
  { freq: 1000, label: '1 kHz' },
  { freq: 3500, label: '3.5 kHz' },
  { freq: 10000, label: '10 kHz' },
] as const;

const starterUrlCache = new Map<number, string>();

interface ChordConfig {
  bpm: number;
  chords: number[][];
  bassOffset: number;
  brightness: number;
  shimmer: number;
}

const STARTER_COMPOSITIONS: ChordConfig[] = [
  // 0: Tape Loop 04 — warm lo-fi electric piano (Fmaj7 - Em7 - Dm7 - Cmaj7)
  {
    bpm: 78,
    chords: [
      [174.61, 220.0, 261.63, 329.63],
      [164.81, 196.0, 246.94, 293.66],
      [146.83, 174.61, 220.0, 261.63],
      [130.81, 164.81, 196.0, 246.94],
    ],
    bassOffset: 0.5,
    brightness: 0.35,
    shimmer: 0.2,
  },
  // 1: Nocturne in Glass — cool midnight ambient piano (Cm9 - Abmaj7 - Fm9 - G7sus4)
  {
    bpm: 72,
    chords: [
      [130.81, 155.56, 196.0, 293.66],
      [207.65, 261.63, 311.13, 392.0],
      [174.61, 207.65, 261.63, 349.23],
      [196.0, 261.63, 293.66, 349.23],
    ],
    bassOffset: 0.5,
    brightness: 0.45,
    shimmer: 0.35,
  },
  // 2: Greenhouse Rain — serene botanical pads (Dmaj9 - Bm7 - Gmaj7 - Asus2)
  {
    bpm: 68,
    chords: [
      [146.83, 185.0, 220.0, 329.63],
      [123.47, 146.83, 185.0, 220.0],
      [196.0, 246.94, 293.66, 369.99],
      [220.0, 246.94, 329.63, 440.0],
    ],
    bassOffset: 0.5,
    brightness: 0.28,
    shimmer: 0.42,
  },
  // 3: Redline Velvet — warm late-night downtempo synth (Am9 - Fmaj7 - Dm9 - E7)
  {
    bpm: 86,
    chords: [
      [220.0, 261.63, 329.63, 493.88],
      [174.61, 220.0, 261.63, 329.63],
      [146.83, 174.61, 261.63, 329.63],
      [164.81, 207.65, 246.94, 293.66],
    ],
    bassOffset: 0.5,
    brightness: 0.5,
    shimmer: 0.18,
  },
  // 4: Sunlit Concrete — warm acoustic pulse (Ebmaj7 - Cm7 - Fm7 - Bb9)
  {
    bpm: 82,
    chords: [
      [155.56, 196.0, 233.08, 293.66],
      [130.81, 155.56, 196.0, 233.08],
      [174.61, 207.65, 261.63, 311.13],
      [233.08, 261.63, 349.23, 415.3],
    ],
    bassOffset: 0.5,
    brightness: 0.4,
    shimmer: 0.26,
  },
  // 5: Dusk Telemetry — atmospheric twilight arpeggio (Em9 - Cmaj7 - Am9 - B7sus4)
  {
    bpm: 76,
    chords: [
      [164.81, 196.0, 246.94, 369.99],
      [130.81, 164.81, 196.0, 246.94],
      [220.0, 261.63, 329.63, 493.88],
      [123.47, 164.81, 185.0, 246.94],
    ],
    bassOffset: 0.5,
    brightness: 0.42,
    shimmer: 0.38,
  },
];

function writeString(view: DataView, offset: number, str: string) {
  for (let i = 0; i < str.length; i++) {
    view.setUint8(offset + i, str.charCodeAt(i));
  }
}

/**
 * Generates a warm, pleasant stereo WAV audio URL for a starter track seed.
 * Uses 22050Hz 16-bit stereo (~45s = ~3.9MB in memory, synthesizes in <45ms).
 */
export function getStarterAudioUrl(seedIndex: number, durationSec = 48): string {
  const cached = starterUrlCache.get(seedIndex);
  if (cached) return cached;

  const config = STARTER_COMPOSITIONS[seedIndex % STARTER_COMPOSITIONS.length];
  const sampleRate = 22050;
  const numChannels = 2;
  const numSamples = Math.floor(sampleRate * durationSec);
  const bytesPerSample = 2;
  const dataSize = numSamples * numChannels * bytesPerSample;
  const buffer = new ArrayBuffer(44 + dataSize);
  const view = new DataView(buffer);

  writeString(view, 0, 'RIFF');
  view.setUint32(4, 36 + dataSize, true);
  writeString(view, 8, 'WAVE');
  writeString(view, 12, 'fmt ');
  view.setUint32(16, 16, true);
  view.setUint16(20, 1, true);
  view.setUint16(22, numChannels, true);
  view.setUint32(24, sampleRate, true);
  view.setUint32(28, sampleRate * numChannels * bytesPerSample, true);
  view.setUint16(32, numChannels * bytesPerSample, true);
  view.setUint16(34, 16, true);
  writeString(view, 36, 'data');
  view.setUint32(40, dataSize, true);

  const beatDur = 60 / config.bpm;
  const barDur = beatDur * 4;
  const twoPi = Math.PI * 2;
  let offset = 44;

  for (let i = 0; i < numSamples; i++) {
    const t = i / sampleRate;
    const barIndex = Math.floor(t / barDur);
    const barPos = t % barDur;
    const beatPos = t % beatDur;
    const chord = config.chords[barIndex % config.chords.length];

    // Smooth global fade in/out
    let masterEnv = 1;
    if (t < 1.5) masterEnv = t / 1.5;
    else if (t > durationSec - 2.5) masterEnv = Math.max(0, (durationSec - t) / 2.5);

    // Warm chord swell envelope per bar
    const padAttack = Math.min(1, barPos / 0.35);
    const padRelease = Math.min(1, (barDur - barPos) / 0.4);
    const padEnv = padAttack * padRelease;

    // Gentle Rhodes electric piano chord + harmonics
    let left = 0;
    let right = 0;
    for (let n = 0; n < chord.length; n++) {
      const f = chord[n];
      const detune = (n - 1.5) * 0.25;
      const fundamentalL = Math.sin(twoPi * (f + detune) * t);
      const fundamentalR = Math.sin(twoPi * (f - detune) * t);
      const harmonic = Math.sin(twoPi * f * 2 * t) * config.brightness * Math.exp(-barPos * 1.4);
      const panL = 0.72 + (n % 2 === 0 ? 0.22 : -0.18);
      const panR = 0.72 + (n % 2 === 0 ? -0.18 : 0.22);
      left += (fundamentalL + harmonic) * panL * 0.11 * padEnv;
      right += (fundamentalR + harmonic) * panR * 0.11 * padEnv;
    }

    // Soft pulsing sub-bass on root
    const bassFreq = chord[0] * config.bassOffset;
    const bassEnv = Math.exp(-beatPos * 2.4) * (0.65 + 0.35 * Math.sin(twoPi * 0.25 * t));
    const bass = Math.sin(twoPi * bassFreq * t) * 0.2 * bassEnv;
    left += bass;
    right += bass;

    // Subtle arpeggiated studio bell motif
    const stepIndex = Math.floor(t / (beatDur * 0.5));
    const stepPos = t % (beatDur * 0.5);
    const arpFreq = chord[stepIndex % chord.length] * 2;
    const arpEnv = Math.exp(-stepPos * 7.5) * config.shimmer;
    const arpSig = Math.sin(twoPi * arpFreq * t) * arpEnv * 0.16;
    const arpPan = Math.sin(stepIndex * 0.9) * 0.35;
    left += arpSig * (0.5 - arpPan);
    right += arpSig * (0.5 + arpPan);

    // Gentle soft clip warmth
    const outL = Math.tanh(left * masterEnv * 1.15);
    const outR = Math.tanh(right * masterEnv * 1.15);

    view.setInt16(offset, Math.max(-1, Math.min(1, outL)) * 32767, true);
    offset += 2;
    view.setInt16(offset, Math.max(-1, Math.min(1, outR)) * 32767, true);
    offset += 2;
  }

  const blob = new Blob([buffer], { type: 'audio/wav' });
  const url = URL.createObjectURL(blob);
  starterUrlCache.set(seedIndex, url);
  return url;
}

export class StudioAudioGraph {
  private ctx: AudioContext | null = null;
  private source: MediaElementAudioSourceNode | null = null;
  private filters: BiquadFilterNode[] = [];
  private gainNode: GainNode | null = null;
  private attachedEl: HTMLAudioElement | null = null;

  public ensureConnected(audioEl: HTMLAudioElement, gains: number[], eqEnabled: boolean): void {
    if (typeof window === 'undefined') return;
    if (!this.ctx) {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
      if (!AudioCtx) return;
      this.ctx = new AudioCtx();
    }

    if (this.ctx.state === 'suspended') {
      void this.ctx.resume().catch(() => {});
    }

    if (this.attachedEl !== audioEl) {
      try {
        this.source = this.ctx.createMediaElementSource(audioEl);
        this.filters = EQ_FREQUENCIES.map((band, index) => {
          const filter = this.ctx!.createBiquadFilter();
          filter.type =
            index === 0 ? 'lowshelf' : index === EQ_FREQUENCIES.length - 1 ? 'highshelf' : 'peaking';
          filter.frequency.value = band.freq;
          filter.Q.value = 1.1;
          filter.gain.value = eqEnabled ? gains[index] ?? 0 : 0;
          return filter;
        });
        this.gainNode = this.ctx.createGain();
        this.gainNode.gain.value = 1;

        let current: AudioNode = this.source;
        for (const filter of this.filters) {
          current.connect(filter);
          current = filter;
        }
        current.connect(this.gainNode);
        this.gainNode.connect(this.ctx.destination);
        this.attachedEl = audioEl;
      } catch {
        // Fallback safely to native audio element output if Web Audio cannot attach
      }
    }
  }

  public updateEq(gains: number[], enabled: boolean): void {
    if (this.filters.length === 0 || !this.ctx) return;
    const now = this.ctx.currentTime;
    this.filters.forEach((filter, idx) => {
      const targetGain = enabled ? Math.max(-12, Math.min(12, gains[idx] ?? 0)) : 0;
      filter.gain.setTargetAtTime(targetGain, now, 0.02);
    });
  }
}
