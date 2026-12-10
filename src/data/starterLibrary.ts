import type { EqPreset, Playlist, Track } from '../types/music';

export const BUILT_IN_EQ_PRESETS: EqPreset[] = [
  { name: 'Flat', gains: [0, 0, 0, 0, 0, 0] },
  { name: 'Studio Warm', gains: [2.5, 1.5, 0.5, -0.5, 1, 2] },
  { name: 'Bass Boost', gains: [6, 4, 1, 0, -0.5, 0.5] },
  { name: 'Vocal Clarity', gains: [-2, -1, 2, 4, 3, 1] },
  { name: 'Late Night', gains: [2, 1, -1, -1.5, -1, -2.5] },
  { name: 'Electronic', gains: [4.5, 2.5, -1, 1.5, 3, 4] },
];

const now = 1732900000000;

export const STARTER_TRACKS: Track[] = [
  {
    id: 'starter-tape-loop-04',
    title: 'Tape Loop 04',
    artist: 'Kaito Mori',
    album: 'Analog Room Studies',
    duration: 48,
    source: 'starter',
    starterSeed: 0,
    artworkMotif: 'amber-tape',
    accentHex: '#E59852',
    formatLabel: 'Studio · WAV',
    addedAt: now - 600000,
    playCount: 4,
    isFavorite: true,
    lrcLyrics: `[00:01.00]Warm tungsten across the mastering desk
[00:07.50]Quarter-inch tape settling into the groove
[00:14.00]No static feeds, no borrowed noise
[00:20.50]Just room tone and slow electric keys
[00:27.00]Hold the chord while the reels turn quiet
[00:34.00]Midnight hum in amber and shadow
[00:41.00]Let the final decay fade back to silence`,
  },
  {
    id: 'starter-nocturne-in-glass',
    title: 'Nocturne in Glass',
    artist: 'Sora & The Pines',
    album: 'Blue Hour Architecture',
    duration: 48,
    source: 'starter',
    starterSeed: 1,
    artworkMotif: 'cobalt-drift',
    accentHex: '#6395F2',
    formatLabel: 'Studio · WAV',
    addedAt: now - 500000,
    playCount: 2,
    isFavorite: true,
    lrcLyrics: `[00:01.50]Rain traces lines along the tower glass
[00:08.50]Cobalt reflections drift across the floor
[00:15.50]City lights blur to soft harmonic chords
[00:22.50]A quiet room above the evening traffic
[00:29.50]Every echo finds its own slow cadence
[00:37.00]Night holds steady through the windowpane`,
  },
  {
    id: 'starter-greenhouse-rain',
    title: 'Greenhouse Rain',
    artist: 'Lumen Field',
    album: 'Botanical Static',
    duration: 48,
    source: 'starter',
    starterSeed: 2,
    artworkMotif: 'emerald-moss',
    accentHex: '#4EC28A',
    formatLabel: 'Studio · WAV',
    addedAt: now - 400000,
    playCount: 1,
    isFavorite: false,
    lrcLyrics: `[00:02.00]Mist gathers on the frosted emerald panes
[00:09.00]Soft percussion from the cedar roof
[00:16.50]Ferns lean toward the overcast afternoon
[00:24.00]Slow resonant chords breathe in stereo
[00:32.00]Unrushed air inside the glass conservatory
[00:40.00]Water drops settle into calm stillness`,
  },
  {
    id: 'starter-redline-velvet',
    title: 'Redline Velvet',
    artist: 'Maren Sol',
    album: 'After Hours Pressings',
    duration: 48,
    source: 'starter',
    starterSeed: 3,
    artworkMotif: 'crimson-velvet',
    accentHex: '#E0607E',
    formatLabel: 'Studio · WAV',
    addedAt: now - 300000,
    playCount: 3,
    isFavorite: false,
    lrcLyrics: `[00:01.20]Low needle drop in crimson spotlight
[00:07.80]Sub-bass pulse beneath the velvet curtain
[00:14.80]Warm saturation on the analog bus
[00:21.50]Late shift shadows leaning on the console
[00:28.50]Slow syncopation through the quiet hallway
[00:36.00]Hold the tempo till the streetlights dim`,
  },
  {
    id: 'starter-sunlit-concrete',
    title: 'Sunlit Concrete',
    artist: 'Nadia Vance',
    album: 'Mineral Forms',
    duration: 48,
    source: 'starter',
    starterSeed: 4,
    artworkMotif: 'ochre-desert',
    accentHex: '#E3B341',
    formatLabel: 'Studio · WAV',
    addedAt: now - 200000,
    playCount: 1,
    isFavorite: false,
    lrcLyrics: `[00:01.50]Diagonal afternoon cuts the concrete stair
[00:08.50]Warm ochre light across raw geometry
[00:16.00]Steady pulse echoing off mineral walls
[00:23.50]Clean lines, open air, zero static
[00:31.50]Golden hour lengthens every shadow
[00:39.50]Silence settles as the sun dips low`,
  },
  {
    id: 'starter-dusk-telemetry',
    title: 'Dusk Telemetry',
    artist: 'Oslo Static',
    album: 'Horizon Line',
    duration: 48,
    source: 'starter',
    starterSeed: 5,
    artworkMotif: 'violet-dusk',
    accentHex: '#A78BFA',
    formatLabel: 'Studio · WAV',
    addedAt: now - 100000,
    playCount: 2,
    isFavorite: true,
    lrcLyrics: `[00:01.50]Indigo tide flattens to a quiet mirror
[00:08.80]Distant arpeggios trace the northern sky
[00:16.20]Violet haze along the calm horizon
[00:24.00]No signal noise between here and the shore
[00:32.00]Slow harmonic bells dissolve in twilight
[00:40.00]Night arrives without a single seam`,
  },
];

export const STARTER_PLAYLISTS: Playlist[] = [
  {
    id: 'playlist-late-night-focus',
    name: 'Late Night Focus',
    description: 'Warm analog loops and quiet nocturnal textures for deep work.',
    trackIds: [
      'starter-tape-loop-04',
      'starter-nocturne-in-glass',
      'starter-dusk-telemetry',
    ],
    createdAt: now - 600000,
    updatedAt: now - 100000,
  },
  {
    id: 'playlist-analog-sessions',
    name: 'Analog Sessions',
    description: 'Studio mastering room sketches and tactile instrumental grooves.',
    trackIds: [
      'starter-redline-velvet',
      'starter-sunlit-concrete',
      'starter-greenhouse-rain',
      'starter-tape-loop-04',
    ],
    createdAt: now - 500000,
    updatedAt: now - 50000,
  },
];
