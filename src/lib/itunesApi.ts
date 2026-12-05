import { Track } from '../types/music';

interface ItunesResult {
  trackId?: number;
  collectionId?: number;
  artistId?: number;
  trackName?: string;
  collectionName?: string;
  artistName?: string;
  artworkUrl100?: string;
  previewUrl?: string;
  primaryGenreName?: string;
  trackTimeMillis?: number;
  releaseDate?: string;
  kind?: string;
  wrapperType?: string;
}

function upgradeArtwork(url?: string): string {
  if (!url) return '/src/assets/images/cover_neon_pulse_1796486089920.jpg';
  return url.replace(/^http:\/\//i, 'https://').replace(/100x100bb/i, '600x600bb');
}

export async function searchItunesMusic(
  term: string,
  limit = 20,
): Promise<Track[]> {
  const trimmed = term.trim();
  if (!trimmed) return [];

  const endpoint = `https://itunes.apple.com/search?term=${encodeURIComponent(
    trimmed,
  )}&media=music&entity=song&limit=${limit}`;

  const res = await fetch(endpoint);
  if (!res.ok) {
    throw new Error(`iTunes Search error (${res.status})`);
  }

  const data = (await res.json()) as { results?: ItunesResult[] };
  return (data.results || [])
    .filter((item) => item.trackId && item.previewUrl && item.trackName)
    .map((item) => {
      const year = item.releaseDate ? new Date(item.releaseDate).getFullYear() : 2026;
      const previewDurationSec = item.trackTimeMillis
        ? Math.min(30, Math.max(20, Math.round(item.trackTimeMillis / 1000)))
        : 30;
      return {
        id: `itunes_${item.trackId}`,
        title: item.trackName || 'Unknown Track',
        artistName: item.artistName || 'Unknown Artist',
        artistId: item.artistId ? `itunes_art_${item.artistId}` : 'itunes_art_unknown',
        albumTitle: item.collectionName || 'Single',
        albumId: item.collectionId ? `itunes_alb_${item.collectionId}` : 'itunes_alb_single',
        durationSec: previewDurationSec,
        coverUrl: upgradeArtwork(item.artworkUrl100),
        audioUrl: (item.previewUrl || '').replace(/^http:\/\//i, 'https://'),
        source: 'itunes',
        genre: item.primaryGenreName || 'Pop',
        releaseYear: Number.isNaN(year) ? 2026 : year,
      };
    });
}

export async function searchItunesPodcasts(
  term: string,
  limit = 12,
): Promise<Track[]> {
  const trimmed = term.trim();
  if (!trimmed) return [];

  const endpoint = `https://itunes.apple.com/search?term=${encodeURIComponent(
    trimmed,
  )}&media=podcast&entity=podcastEpisode&limit=${limit}`;

  const res = await fetch(endpoint);
  if (!res.ok) return [];

  const data = (await res.json()) as { results?: ItunesResult[] };
  return (data.results || [])
    .filter((item) => item.trackId && item.previewUrl && item.trackName)
    .map((item) => {
      const year = item.releaseDate ? new Date(item.releaseDate).getFullYear() : 2026;
      return {
        id: `itunes_pod_${item.trackId}`,
        title: item.trackName || 'Podcast Episode',
        artistName: item.artistName || item.collectionName || 'Podcast Host',
        artistId: item.artistId ? `itunes_art_${item.artistId}` : 'itunes_art_pod',
        albumTitle: item.collectionName || 'Podcast',
        albumId: item.collectionId ? `itunes_alb_${item.collectionId}` : 'itunes_alb_pod',
        durationSec: 30,
        coverUrl: upgradeArtwork(item.artworkUrl100),
        audioUrl: (item.previewUrl || '').replace(/^http:\/\//i, 'https://'),
        source: 'podcast',
        genre: item.primaryGenreName || 'Podcast',
        releaseYear: Number.isNaN(year) ? 2026 : year,
        podcastShow: item.collectionName,
      };
    });
}
