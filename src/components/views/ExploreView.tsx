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

  const globalTopTracks = REGIONAL_CHARTS[0].trackIds
    .map((id) => trackMap[id])
    .filter((t): t is Track => Boolean(t));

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
          onClick={() => void playQueue(globalTopTracks, 0)}
          className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-emerald-500 text-zinc-950 text-xs font-semibold hover:bg-emerald-400 transition-colors w-fit whitespace-nowrap"
        >
          <Play className="w-4 h-4 fill-zinc-950" />
          Play Global Top 50
        </button>
      </div>

      {/* Genre Filter Bar */}
      <section>
        <div className="flex flex-wrap items-center gap-2">
          {['All', 'Electronic', 'Synthwave', 'Ambient', 'Lo-Fi Beats', 'Indie Electronic'].map(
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

      {/* Regional Charts */}
      <section>
        <div className="flex items-center gap-2 mb-4">
          <Globe className="w-4 h-4 text-emerald-400" />
          <h3 className="font-display text-xl font-bold text-white">
            Global & Regional Charts
          </h3>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {REGIONAL_CHARTS.map((chart) => {
            const chartTracks = chart.trackIds
              .map((id) => trackMap[id])
              .filter((t): t is Track => Boolean(t));
            return (
              <div
                key={chart.id}
                className="p-5 rounded-2xl bg-white/[0.03] border border-white/[0.07] flex flex-col justify-between gap-4"
              >
                <div>
                  <div className="text-base font-bold text-white">{chart.title}</div>
                  <div className="text-xs text-zinc-400 mt-0.5">{chart.region}</div>
                  <div className="mt-4 space-y-2">
                    {chartTracks.slice(0, 3).map((t, i) => (
                      <div key={t.id} className="flex items-center gap-2.5 text-xs">
                        <span className="font-mono-nums text-zinc-500 w-4">{i + 1}</span>
                        <span className="text-zinc-200 truncate flex-1">{t.title}</span>
                        <span className="text-zinc-500 truncate max-w-[90px]">{t.artistName}</span>
                      </div>
                    ))}
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => void playQueue(chartTracks, 0)}
                  className="inline-flex items-center justify-center gap-2 py-2 px-4 rounded-xl bg-white/[0.07] hover:bg-emerald-500 hover:text-zinc-950 text-white text-xs font-semibold transition-colors"
                >
                  <Play className="w-3.5 h-3.5 fill-current" />
                  Play Chart
                </button>
              </div>
            );
          })}
        </div>
      </section>

      {/* Mood Playlists */}
      <section>
        <div className="flex items-center gap-2 mb-4">
          <Sparkles className="w-4 h-4 text-violet-400" />
          <h3 className="font-display text-xl font-bold text-white">Mood Playlists</h3>
        </div>
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
          {CURATED_PLAYLISTS.map((pl) => (
            <div
              key={pl.id}
              onClick={() => {
                setSelectedPlaylistId(pl.id);
                setActiveSection('playlists');
              }}
              className="group p-3.5 rounded-2xl bg-white/[0.03] hover:bg-white/[0.07] border border-white/[0.06] cursor-pointer transition-colors"
            >
              <ArtworkImage
                src={pl.coverKey}
                alt={pl.name}
                className="w-full aspect-square mb-3"
                rounded="rounded-xl"
              />
              <div className="text-sm font-semibold text-white truncate">{pl.name}</div>
              <div className="text-xs text-zinc-400 mt-1 line-clamp-2">{pl.description}</div>
            </div>
          ))}
        </div>
      </section>

      {/* Filtered Tracks / New Releases */}
      <section>
        <h3 className="font-display text-xl font-bold text-white mb-3">
          {selectedGenre === 'All' ? 'New Releases' : `${selectedGenre} Spotlight`}
        </h3>
        <div className="rounded-2xl bg-white/[0.02] border border-white/[0.06] p-2">
          {filteredTracks.map((track, idx) => (
            <TrackRow
              key={track.id}
              track={track}
              index={idx}
              contextQueue={filteredTracks}
            />
          ))}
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
              onClick={() => setSelectedGenre(g.name === 'Modern Classical' ? 'Classical' : g.name)}
              className={`p-4 rounded-2xl bg-gradient-to-br ${g.gradient} border border-white/[0.08] text-left hover:scale-[1.01] transition-transform`}
            >
              <div className="text-base font-bold text-white">{g.name}</div>
              <div className="text-xs text-zinc-300/80 mt-0.5">{g.subtitle}</div>
            </button>
          ))}
        </div>
      </section>

      {/* Recommended Artists */}
      <section>
        <h3 className="font-display text-xl font-bold text-white mb-4">Recommended Artists</h3>
        <div className="grid grid-cols-2 sm:grid-cols-5 gap-4">
          {CATALOG_ARTISTS.map((artist) => (
            <button
              key={artist.id}
              type="button"
              onClick={() => {
                setSelectedArtistId(artist.id);
                setActiveSection('artists');
              }}
              className="p-4 rounded-2xl bg-white/[0.03] hover:bg-white/[0.07] border border-white/[0.06] transition-colors text-center"
            >
              <ArtworkImage
                src={artist.imageUrl}
                alt={artist.name}
                className="w-24 h-24 mx-auto mb-3"
                rounded="rounded-full"
              />
              <div className="text-sm font-semibold text-white truncate">{artist.name}</div>
              <div className="text-xs text-zinc-400 mt-0.5 truncate">{artist.monthlyListeners}</div>
            </button>
          ))}
        </div>
      </section>
    </div>
  );
};
