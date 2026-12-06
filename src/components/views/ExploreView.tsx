import React, { useState } from 'react';
import { Globe, Play, Sparkles } from 'lucide-react';
import {
  CATALOG_ARTISTS,
  CATALOG_TRACKS,
  CURATED_PLAYLISTS,
  GENRE_TILES,
  REGIONAL_CHARTS,
} from '../../data/catalog';
import { useSonicWave } from '../../context/SonicWaveContext';
import { Track } from '../../types/music';
import { ArtworkImage } from '../ArtworkImage';
import { TrackRow } from '../TrackRow';

export const ExploreView: React.FC = () => {
  const {
    trackMap,
    playQueue,
    setActiveSection,
    setSelectedArtistId,
    setSelectedPlaylistId,
  } = useSonicWave();

  const [selectedGenre, setSelectedGenre] = useState<string>('All');

  const musicTracks = CATALOG_TRACKS.filter((t) => t.source === 'catalog');
  const filteredTracks =
    selectedGenre === 'All'
      ? musicTracks
      : musicTracks.filter((t) =>
          t.genre.toLowerCase().includes(selectedGenre.toLowerCase()),
        );

  const globalTopTracks: Track[] = [];

  return (
    <div className="space-y-10 pb-8">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h2 className="font-display text-2xl sm:text-3xl font-bold text-white">
            Explore Soundscapes
          </h2>
          <p className="text-sm text-zinc-400 mt-1">
            Global Top 50, regional charts, curated mood playlists, and genre spotlights.
          </p>
        </div>
        <button
          type="button"
          onClick={() => setActiveSection('drive')}
          className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-emerald-500 text-zinc-950 text-xs font-semibold hover:bg-emerald-400 transition-colors w-fit whitespace-nowrap"
        >
          Connect Google Drive
        </button>
      </div>

      {/* Genre Filter Bar */}
      <section>
        <div className="flex flex-wrap items-center gap-2">
          {['All', 'Electronic', 'Synthwave', 'Ambient', 'Lo-Fi Beats'].map(
            (genre) => (
              <button
                key={genre}
                type="button"
                onClick={() => setSelectedGenre(genre)}
                className={`px-3.5 py-2 rounded-xl text-xs font-medium transition-colors whitespace-nowrap ${
                  selectedGenre === genre
                    ? 'bg-emerald-500 text-zinc-950 font-semibold'
                    : 'bg-white/[0.04] text-zinc-300 hover:bg-white/[0.08] border border-white/[0.07]'
                }`}
              >
                {genre}
              </button>
            ),
          )}
        </div>
      </section>

      {/* Genres Grid */}
      <section>
        <h3 className="font-display text-xl font-bold text-white mb-4">All Genres</h3>
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
          {GENRE_TILES.map((g) => (
            <button
              key={g.id}
              type="button"
              onClick={() => setSelectedGenre(g.name)}
              className={`p-4 rounded-2xl bg-gradient-to-br ${g.gradient} border border-white/[0.08] text-left hover:scale-[1.01] transition-transform`}
            >
              <div className="text-base font-bold text-white">{g.name}</div>
              <div className="text-xs text-zinc-300/80 mt-0.5">{g.subtitle}</div>
            </button>
          ))}
        </div>
      </section>
    </div>
  );
};
