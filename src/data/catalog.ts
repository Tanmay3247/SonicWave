import { Album, Artist, GenreTile, Playlist, Track } from '../types/music';

export const ART_HERO_STAGE = '/src/assets/images/hero_sonic_stage_1796486089109.jpg';
export const ART_MIDNIGHT_ECHOES = '/src/assets/images/cover_midnight_echoes_1796486089177.jpg';
export const ART_NEON_PULSE = '/src/assets/images/cover_neon_pulse_1796486089920.jpg';
export const ART_VELVET_HORIZON = '/src/assets/images/cover_velvet_horizon_1796486090095.jpg';
export const ART_DEEP_FOCUS = '/src/assets/images/cover_deep_focus_1796486090312.jpg';
export const ART_ARTIST_ARIA = '/src/assets/images/artist_portrait_aria_1796486090731.jpg';

export const CATALOG_ARTISTS: Artist[] = [];

export const CATALOG_ALBUMS: Album[] = [];

export function resolveCatalogTrackAudio(track: Track): string {
  return track.audioUrl;
}

export const CATALOG_TRACKS: Track[] = [];

export const CURATED_PLAYLISTS: Playlist[] = [];

export const GENRE_TILES: GenreTile[] = [
  {
    id: 'genre_electronic',
    name: 'Electronic',
    subtitle: 'Analog & Modular',
    gradient: 'from-emerald-900/90 via-zinc-900 to-zinc-950',
    accentHex: '#10B981',
  },
  {
    id: 'genre_synthwave',
    name: 'Synthwave',
    subtitle: 'Nocturnal Horizon',
    gradient: 'from-violet-900/90 via-zinc-900 to-zinc-950',
    accentHex: '#8B5CF6',
  },
  {
    id: 'genre_ambient',
    name: 'Ambient',
    subtitle: 'Spatial Focus',
    gradient: 'from-teal-900/80 via-zinc-900 to-zinc-950',
    accentHex: '#14B8A6',
  },
  {
    id: 'genre_lofi',
    name: 'Lo-Fi Beats',
    subtitle: 'Late Night Study',
    gradient: 'from-indigo-900/85 via-zinc-900 to-zinc-950',
    accentHex: '#6366F1',
  },
];

export const TRENDING_SEARCHES = ['Tame Impala', 'Daft Punk', 'Bonobo', 'Tycho', 'Ambient'];

export const REGIONAL_CHARTS = [];
