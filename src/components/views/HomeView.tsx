import React from 'react';
import { ChevronRight, Play } from 'lucide-react';
import {
  ART_HERO_STAGE,
  CATALOG_ALBUMS,
  CATALOG_ARTISTS,
  CATALOG_TRACKS,
  CURATED_PLAYLISTS,
  GENRE_TILES,
  REGIONAL_CHARTS,
} from '../../data/catalog';
import { useSonicWave } from '../../context/SonicWaveContext';
import { Playlist, Track } from '../../types/music';
import { ArtworkImage } from '../ArtworkImage';
import { TrackRow } from '../TrackRow';

function getTimeGreeting(): string {
  const hour = new Date().getHours();
  if (hour < 12) return 'Good morning';
  if (hour < 18) return 'Good afternoon';
  return 'Good evening';
}

export const HomeView: React.FC = () => {
  const {
    profile,
    recentlyPlayed,
    trackMap,
    playTrack,
    playQueue,
    setActiveSection,
    setSelectedAlbumId,
    setSelectedArtistId,
    setSelectedPlaylistId,
    setSearchQuery,
  } = useSonicWave();

  const musicTracks = CATALOG_TRACKS.filter((t) => t.source === 'catalog');
  const trendingSongs = musicTracks.slice(0, 5);
  const newReleases = musicTracks.slice(5, 11);

  const recentTracks: Track[] = recentlyPlayed
    .map((entry) => trackMap[entry.trackId])
    .filter((t): t is Track => Boolean(t))
    .slice(0, 6);

  const resolvePlaylistTracks = (pl: Playlist): Track[] =>
    pl.trackIds.map((id) => trackMap[id]).filter((t): t is Track => Boolean(t));

  return (
    <div className="space-y-10 pb-8">
      {/* Hero Banner */}
      <section className="relative overflow-hidden rounded-2xl border border-white/[0.08] bg-zinc-900">
        <img
          src={ART_HERO_STAGE}
          alt="SonicWave mastering studio"
          referrerPolicy="no-referrer"
          className="w-full h-64 sm:h-72 object-cover object-center opacity-70"
        />
        <div className="absolute inset-0 bg-gradient-to-r from-[#09090b] via-[#09090b]/80 to-transparent" />
        <div className="absolute inset-0 bg-gradient-to-t from-[#09090b] via-transparent to-transparent" />
        <div className="absolute inset-0 p-6 sm:p-8 flex flex-col justify-end max-w-2xl">
          <p className="text-xs font-medium text-emerald-400 mb-2">
            {getTimeGreeting()}, {profile.displayName}
          </p>
          <h2 className="font-display text-2xl sm:text-4xl font-bold text-white tracking-tight text-balance">
            Connect your Google Drive or search online music to begin.
          </h2>
          <p className="text-sm text-zinc-300 mt-2 max-w-lg">
            Stream your personal lossless library directly from Google Drive or search millions of online iTunes tracks and podcasts.
          </p>
          <div className="flex flex-wrap items-center gap-3 mt-5">
            <button
              type="button"
              onClick={() => setActiveSection('drive')}
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-emerald-500 text-zinc-950 text-sm font-semibold hover:bg-emerald-400 transition-colors whitespace-nowrap"
            >
              Connect Google Drive
            </button>
            <button
              type="button"
              onClick={() => setActiveSection('search')}
              className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-white/[0.08] text-white text-sm font-medium hover:bg-white/[0.14] transition-colors whitespace-nowrap"
            >
              Search Online Music
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>
        </div>
      </section>

      {/* Recently Played */}
      {recentTracks.length > 0 && (
        <section>
          <div className="flex items-center justify-between mb-4">
            <h3 className="font-display text-xl font-bold text-white">Recently Played</h3>
            <button
              type="button"
              onClick={() => setActiveSection('recent')}
              className="text-xs font-medium text-zinc-400 hover:text-emerald-400 transition-colors"
            >
              View all
            </button>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
            {recentTracks.map((track) => (
              <button
                key={track.id}
                type="button"
                onClick={() => void playTrack(track, recentTracks)}
                className="group flex items-center gap-3 p-2.5 rounded-xl bg-white/[0.04] hover:bg-white/[0.08] border border-white/[0.06] transition-colors text-left"
              >
                <ArtworkImage src={track.coverUrl} alt={track.title} className="w-12 h-12" />
                <div className="min-w-0 flex-1">
                  <div className="text-sm font-semibold text-white truncate group-hover:text-emerald-400 transition-colors">
                    {track.title}
                  </div>
                  <div className="text-xs text-zinc-400 truncate">{track.artistName}</div>
                </div>
                <div className="w-8 h-8 rounded-full bg-emerald-500 text-zinc-950 flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity shrink-0 mr-1">
                  <Play className="w-3.5 h-3.5 fill-zinc-950 ml-0.5" />
                </div>
              </button>
            ))}
          </div>
        </section>
      )}

      {/* Made for You Playlists */}
      {CURATED_PLAYLISTS.length > 0 && (
        <section>
          <div className="flex items-center justify-between mb-4">
            <h3 className="font-display text-xl font-bold text-white">Made for You</h3>
            <button
              type="button"
              onClick={() => setActiveSection('playlists')}
              className="text-xs font-medium text-zinc-400 hover:text-emerald-400 transition-colors"
            >
              Your playlists
            </button>
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
            {CURATED_PLAYLISTS.map((pl) => {
              const plTracks = resolvePlaylistTracks(pl);
              return (
                <div
                  key={pl.id}
                  onClick={() => {
                    setSelectedPlaylistId(pl.id);
                    setActiveSection('playlists');
                  }}
                  className="group p-3.5 rounded-2xl bg-white/[0.03] hover:bg-white/[0.07] border border-white/[0.06] transition-colors cursor-pointer"
                >
                  <div className="relative mb-3">
                    <ArtworkImage
                      src={pl.coverKey}
                      alt={pl.name}
                      className="w-full aspect-square"
                      rounded="rounded-xl"
                    />
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        void playQueue(plTracks, 0);
                      }}
                      aria-label={`Play ${pl.name}`}
                      className="absolute right-2.5 bottom-2.5 w-10 h-10 rounded-full bg-emerald-500 text-zinc-950 flex items-center justify-center shadow-xl opacity-0 translate-y-1 group-hover:opacity-100 group-hover:translate-y-0 transition-all hover:bg-emerald-400"
                    >
                      <Play className="w-4 h-4 fill-zinc-950 ml-0.5" />
                    </button>
                  </div>
                  <div className="text-sm font-semibold text-white truncate">{pl.name}</div>
                  <div className="text-xs text-zinc-400 mt-1 line-clamp-2">{pl.description}</div>
                </div>
              );
            })}
          </div>
        </section>
      )}

      {/* Trending Songs & Top Charts Split */}
      {(trendingSongs.length > 0 || REGIONAL_CHARTS.length > 0) && (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {trendingSongs.length > 0 && (
            <section className="lg:col-span-2">
              <div className="flex items-center justify-between mb-3">
                <h3 className="font-display text-xl font-bold text-white">Trending Songs</h3>
                <button
                  type="button"
                  onClick={() => void playQueue(trendingSongs, 0)}
                  className="text-xs font-medium text-emerald-400 hover:text-emerald-300"
                >
                  Play all
                </button>
              </div>
              <div className="rounded-2xl bg-white/[0.02] border border-white/[0.06] p-2">
                {trendingSongs.map((track, idx) => (
                  <TrackRow
                    key={track.id}
                    track={track}
                    index={idx}
                    contextQueue={trendingSongs}
                  />
                ))}
              </div>
            </section>
          )}

          {REGIONAL_CHARTS.length > 0 && (
            <section>
              <div className="flex items-center justify-between mb-3">
                <h3 className="font-display text-xl font-bold text-white">Top Charts</h3>
                <button
                  type="button"
                  onClick={() => setActiveSection('explore')}
                  className="text-xs font-medium text-zinc-400 hover:text-emerald-400"
                >
                  All charts
                </button>
              </div>
              <div className="space-y-3">
                {REGIONAL_CHARTS.map((chart: any) => {
                  const chartTracks = (chart.trackIds || [])
                    .map((id: string) => trackMap[id])
                    .filter((t: Track | undefined): t is Track => Boolean(t));
                  return (
                    <div
                      key={chart.id}
                      onClick={() => void playQueue(chartTracks, 0)}
                      className="group p-4 rounded-2xl bg-white/[0.03] hover:bg-white/[0.07] border border-white/[0.06] cursor-pointer transition-colors flex items-center justify-between gap-3"
                    >
                      <div className="min-w-0">
                        <div className="text-sm font-semibold text-white truncate">{chart.title}</div>
                        <div className="text-xs text-zinc-400 mt-0.5 truncate">{chart.region}</div>
                      </div>
                      <button
                        type="button"
                        aria-label={`Play ${chart.title}`}
                        className="w-9 h-9 rounded-full bg-emerald-500/15 text-emerald-400 group-hover:bg-emerald-500 group-hover:text-zinc-950 flex items-center justify-center transition-colors shrink-0"
                      >
                        <Play className="w-4 h-4 fill-current ml-0.5" />
                      </button>
                    </div>
                  );
                })}
              </div>
            </section>
          )}
        </div>
      )}

      {/* Popular Artists */}
      {CATALOG_ARTISTS.length > 0 && (
        <section>
          <div className="flex items-center justify-between mb-4">
            <h3 className="font-display text-xl font-bold text-white">Popular Artists</h3>
            <button
              type="button"
              onClick={() => setActiveSection('artists')}
              className="text-xs font-medium text-zinc-400 hover:text-emerald-400"
            >
              See all
            </button>
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-5 gap-4">
            {CATALOG_ARTISTS.map((artist) => (
              <button
                key={artist.id}
                type="button"
                onClick={() => {
                  setSelectedArtistId(artist.id);
                  setActiveSection('artists');
                }}
                className="group p-4 rounded-2xl bg-white/[0.03] hover:bg-white/[0.07] border border-white/[0.06] transition-colors text-center"
              >
                <ArtworkImage
                  src={artist.imageUrl}
                  alt={artist.name}
                  className="w-28 h-28 mx-auto mb-3 shadow-lg"
                  rounded="rounded-full"
                />
                <div className="text-sm font-semibold text-white truncate group-hover:text-emerald-400 transition-colors">
                  {artist.name}
                </div>
                <div className="text-xs text-zinc-400 mt-0.5 truncate">{artist.genre}</div>
              </button>
            ))}
          </div>
        </section>
      )}

      {/* Recommended Albums & New Releases */}
      {CATALOG_ALBUMS.length > 0 && (
        <section>
          <div className="flex items-center justify-between mb-4">
            <h3 className="font-display text-xl font-bold text-white">Recommended Albums</h3>
            <button
              type="button"
              onClick={() => setActiveSection('albums')}
              className="text-xs font-medium text-zinc-400 hover:text-emerald-400"
            >
              All albums
            </button>
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
            {CATALOG_ALBUMS.map((album) => {
              const albumTracks = album.trackIds
                .map((id) => trackMap[id])
                .filter((t): t is Track => Boolean(t));
              return (
                <div
                  key={album.id}
                  onClick={() => {
                    setSelectedAlbumId(album.id);
                    setActiveSection('albums');
                  }}
                  className="group p-3.5 rounded-2xl bg-white/[0.03] hover:bg-white/[0.07] border border-white/[0.06] transition-colors cursor-pointer"
                >
                  <div className="relative mb-3">
                    <ArtworkImage
                      src={album.coverUrl}
                      alt={album.title}
                      className="w-full aspect-square"
                      rounded="rounded-xl"
                    />
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        void playQueue(albumTracks, 0);
                      }}
                      aria-label={`Play ${album.title}`}
                      className="absolute right-2.5 bottom-2.5 w-10 h-10 rounded-full bg-emerald-500 text-zinc-950 flex items-center justify-center shadow-xl opacity-0 group-hover:opacity-100 transition-opacity"
                    >
                      <Play className="w-4 h-4 fill-zinc-950 ml-0.5" />
                    </button>
                  </div>
                  <div className="text-sm font-semibold text-white truncate">{album.title}</div>
                  <div className="text-xs text-zinc-400 truncate mt-0.5">
                    {album.artistName} · {album.releaseYear}
                  </div>
                </div>
              );
            })}
          </div>
        </section>
      )}

      {/* New Releases Strip */}
      {newReleases.length > 0 && (
        <section>
          <h3 className="font-display text-xl font-bold text-white mb-3">New Releases</h3>
          <div className="rounded-2xl bg-white/[0.02] border border-white/[0.06] p-2">
            {newReleases.map((track, idx) => (
              <TrackRow
                key={track.id}
                track={track}
                index={idx}
                contextQueue={newReleases}
              />
            ))}
          </div>
        </section>
      )}

      {/* Genre Tiles */}
      {GENRE_TILES.length > 0 && (
        <section>
          <h3 className="font-display text-xl font-bold text-white mb-4">Browse Genres</h3>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            {GENRE_TILES.map((genre) => (
              <button
                key={genre.id}
                type="button"
                onClick={() => {
                  setSearchQuery(genre.name);
                  setActiveSection('search');
                }}
                className={`p-4 rounded-2xl bg-gradient-to-br ${genre.gradient} border border-white/[0.08] text-left hover:scale-[1.01] transition-transform`}
              >
                <div className="text-base font-bold text-white">{genre.name}</div>
                <div className="text-xs text-zinc-300/80 mt-0.5">{genre.subtitle}</div>
              </button>
            ))}
          </div>
        </section>
      )}
    </div>
  );
};
