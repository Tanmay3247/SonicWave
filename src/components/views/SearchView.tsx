import React, { useEffect, useMemo, useState } from 'react';
import { Clock, Globe, HardDrive, Loader2, Mic2, Music, Search, TrendingUp, X } from 'lucide-react';
import { CATALOG_TRACKS, GENRE_TILES, TRENDING_SEARCHES } from '../../data/catalog';
import { useSonicWave } from '../../context/SonicWaveContext';
import { searchItunesMusic, searchItunesPodcasts } from '../../lib/itunesApi';
import { Track } from '../../types/music';
import { TrackRow } from '../TrackRow';

type SearchTab = 'all' | 'songs' | 'podcasts' | 'local';

export const SearchView: React.FC = () => {
  const {
    searchQuery,
    setSearchQuery,
    searchHistory,
    logSearchQuery,
    driveTracks,
    registerTracks,
  } = useSonicWave();

  const [tab, setTab] = useState<SearchTab>('all');
  const [onlineSongs, setOnlineSongs] = useState<Track[]>([]);
  const [onlinePodcasts, setOnlinePodcasts] = useState<Track[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [showSuggestions, setShowSuggestions] = useState(false);

  const trimmed = searchQuery.trim();

  // Instant local catalog + Google Drive filter
  const localMatches = useMemo(() => {
    if (!trimmed) return [];
    const q = trimmed.toLowerCase();
    return [...CATALOG_TRACKS, ...driveTracks].filter(
      (t) =>
        t.title.toLowerCase().includes(q) ||
        t.artistName.toLowerCase().includes(q) ||
        t.albumTitle.toLowerCase().includes(q) ||
        t.genre.toLowerCase().includes(q),
    );
  }, [driveTracks, trimmed]);

  const suggestions = useMemo(() => {
    if (!trimmed) return [];
    const q = trimmed.toLowerCase();
    const set = new Set<string>();
    for (const t of [...CATALOG_TRACKS, ...driveTracks]) {
      if (t.title.toLowerCase().includes(q)) set.add(t.title);
      if (t.artistName.toLowerCase().includes(q)) set.add(t.artistName);
    }
    for (const term of TRENDING_SEARCHES) {
      if (term.toLowerCase().includes(q)) set.add(term);
    }
    return Array.from(set).slice(0, 6);
  }, [driveTracks, trimmed]);

  // Debounced live iTunes Search API call
  useEffect(() => {
    if (!trimmed) {
      setOnlineSongs([]);
      setOnlinePodcasts([]);
      setError(null);
      setLoading(false);
      return;
    }

    let cancelled = false;
    setLoading(true);
    setError(null);

    const timer = window.setTimeout(async () => {
      try {
        const [songs, pods] = await Promise.all([
          searchItunesMusic(trimmed, 20),
          searchItunesPodcasts(trimmed, 10),
        ]);
        if (cancelled) return;
        setOnlineSongs(songs);
        setOnlinePodcasts(pods);
        registerTracks([...songs, ...pods]);
      } catch (err) {
        if (cancelled) return;
        setError(
          err instanceof Error
            ? err.message
            : 'Online search unavailable — showing local & Drive matches.',
        );
      } finally {
        if (!cancelled) setLoading(false);
      }
    }, 360);

    return () => {
      cancelled = true;
      window.clearTimeout(timer);
    };
  }, [registerTracks, trimmed]);

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setShowSuggestions(false);
    if (trimmed) void logSearchQuery(trimmed);
  };

  const triggerQuery = (q: string) => {
    setSearchQuery(q);
    setShowSuggestions(false);
    void logSearchQuery(q);
  };

  return (
    <div className="space-y-8 pb-8">
      {/* Search Bar */}
      <form onSubmit={handleSearchSubmit} className="relative max-w-2xl">
        <Search className="w-5 h-5 text-zinc-400 absolute left-4 top-1/2 -translate-y-1/2 pointer-events-none" />
        <input
          type="text"
          value={searchQuery}
          onFocus={() => setShowSuggestions(true)}
          onBlur={() => window.setTimeout(() => setShowSuggestions(false), 180)}
          onChange={(e) => {
            setSearchQuery(e.target.value);
            setShowSuggestions(true);
          }}
          placeholder="Search millions of songs, podcasts, artists, or your Google Drive..."
          className="w-full rounded-2xl bg-white/[0.06] border border-white/[0.1] pl-12 pr-12 py-3.5 text-sm text-white placeholder-zinc-500 focus:outline-none focus:border-emerald-500 transition-colors"
        />
        {searchQuery && (
          <button
            type="button"
            onClick={() => setSearchQuery('')}
            aria-label="Clear search"
            className="absolute right-3.5 top-1/2 -translate-y-1/2 p-1.5 rounded-lg text-zinc-400 hover:text-white"
          >
            <X className="w-4 h-4" />
          </button>
        )}

        {/* Live Suggestions Dropdown */}
        {showSuggestions && suggestions.length > 0 && (
          <div className="absolute left-0 right-0 top-full mt-2 rounded-2xl bg-zinc-900 border border-white/10 shadow-2xl py-2 z-30">
            {suggestions.map((item) => (
              <button
                key={item}
                type="button"
                onMouseDown={() => triggerQuery(item)}
                className="w-full flex items-center gap-3 px-4 py-2 text-sm text-zinc-200 hover:bg-white/[0.06] text-left"
              >
                <Search className="w-3.5 h-3.5 text-zinc-500 shrink-0" />
                <span>{item}</span>
              </button>
            ))}
          </div>
        )}
      </form>

      {/* Category Filter Tabs */}
      {trimmed && (
        <div className="flex flex-wrap items-center gap-1.5 p-1 rounded-xl bg-white/[0.04] border border-white/[0.06] w-fit">
          {(
            [
              { id: 'all', label: 'All Results' },
              { id: 'songs', label: `Online Songs (${onlineSongs.length})` },
              { id: 'podcasts', label: `Podcasts (${onlinePodcasts.length})` },
              { id: 'local', label: `Catalog & Drive (${localMatches.length})` },
            ] as { id: SearchTab; label: string }[]
          ).map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => setTab(item.id)}
              className={`px-3.5 py-1.5 rounded-lg text-xs font-medium transition-colors whitespace-nowrap ${
                tab === item.id
                  ? 'bg-emerald-500 text-zinc-950 font-semibold'
                  : 'text-zinc-400 hover:text-white'
              }`}
            >
              {item.label}
            </button>
          ))}
        </div>
      )}

      {/* Empty Search Landing: History, Trending, Genres */}
      {!trimmed ? (
        <div className="space-y-8">
          {searchHistory.length > 0 && (
            <section>
              <div className="flex items-center gap-2 mb-3 text-sm font-semibold text-zinc-200">
                <Clock className="w-4 h-4 text-emerald-400" />
                <span>Recent Searches</span>
              </div>
              <div className="flex flex-wrap gap-2">
                {searchHistory.slice(0, 10).map((entry) => (
                  <button
                    key={entry.id}
                    type="button"
                    onClick={() => triggerQuery(entry.query)}
                    className="px-3.5 py-2 rounded-xl bg-white/[0.04] hover:bg-white/[0.09] border border-white/[0.07] text-xs font-medium text-zinc-200 transition-colors"
                  >
                    {entry.query}
                  </button>
                ))}
              </div>
            </section>
          )}

          <section>
            <div className="flex items-center gap-2 mb-3 text-sm font-semibold text-zinc-200">
              <TrendingUp className="w-4 h-4 text-violet-400" />
              <span>Trending Searches</span>
            </div>
            <div className="flex flex-wrap gap-2">
              {TRENDING_SEARCHES.map((term) => (
                <button
                  key={term}
                  type="button"
                  onClick={() => triggerQuery(term)}
                  className="px-3.5 py-2 rounded-xl bg-white/[0.04] hover:bg-emerald-500/15 hover:border-emerald-500/30 border border-white/[0.07] text-xs font-medium text-zinc-200 transition-colors"
                >
                  {term}
                </button>
              ))}
            </div>
          </section>

          <section>
            <h3 className="font-display text-lg font-bold text-white mb-4">Explore by Genre</h3>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
              {GENRE_TILES.map((genre) => (
                <button
                  key={genre.id}
                  type="button"
                  onClick={() => triggerQuery(genre.name)}
                  className={`p-4 rounded-2xl bg-gradient-to-br ${genre.gradient} border border-white/[0.08] text-left hover:scale-[1.01] transition-transform`}
                >
                  <div className="text-base font-bold text-white">{genre.name}</div>
                  <div className="text-xs text-zinc-300/80 mt-0.5">{genre.subtitle}</div>
                </button>
              ))}
            </div>
          </section>
        </div>
      ) : (
        <div className="space-y-8">
          {loading && (
            <div className="flex items-center gap-2.5 text-sm text-zinc-400">
              <Loader2 className="w-4 h-4 animate-spin text-emerald-400" />
              <span>Searching iTunes catalog, podcasts, and your Drive library...</span>
            </div>
          )}

          {error && (
            <div className="p-3.5 rounded-xl bg-amber-500/10 border border-amber-500/20 text-xs text-amber-300">
              {error}
            </div>
          )}

          {/* Local Catalog & Drive Results */}
          {(tab === 'all' || tab === 'local') && localMatches.length > 0 && (
            <section>
              <div className="flex items-center gap-2 mb-3">
                <HardDrive className="w-4 h-4 text-emerald-400" />
                <h3 className="font-display text-lg font-bold text-white">
                  Catalog & Google Drive
                </h3>
              </div>
              <div className="rounded-2xl bg-white/[0.02] border border-white/[0.06] p-2">
                {localMatches.map((track, idx) => (
                  <TrackRow
                    key={track.id}
                    track={track}
                    index={idx}
                    contextQueue={localMatches}
                  />
                ))}
              </div>
            </section>
          )}

          {/* Online iTunes Songs */}
          {(tab === 'all' || tab === 'songs') && onlineSongs.length > 0 && (
            <section>
              <div className="flex items-center justify-between mb-3">
                <div className="flex items-center gap-2">
                  <Globe className="w-4 h-4 text-emerald-400" />
                  <h3 className="font-display text-lg font-bold text-white">Online Songs</h3>
                </div>
                <span className="text-xs text-zinc-500">
                  Stream preview, cache offline, or download to device
                </span>
              </div>
              <div className="rounded-2xl bg-white/[0.02] border border-white/[0.06] p-2">
                {onlineSongs.map((track, idx) => (
                  <TrackRow
                    key={track.id}
                    track={track}
                    index={idx}
                    contextQueue={onlineSongs}
                  />
                ))}
              </div>
            </section>
          )}

          {/* Online Podcasts */}
          {(tab === 'all' || tab === 'podcasts') && onlinePodcasts.length > 0 && (
            <section>
              <div className="flex items-center gap-2 mb-3">
                <Mic2 className="w-4 h-4 text-violet-400" />
                <h3 className="font-display text-lg font-bold text-white">Podcast Episodes</h3>
              </div>
              <div className="rounded-2xl bg-white/[0.02] border border-white/[0.06] p-2">
                {onlinePodcasts.map((track, idx) => (
                  <TrackRow
                    key={track.id}
                    track={track}
                    index={idx}
                    contextQueue={onlinePodcasts}
                  />
                ))}
              </div>
            </section>
          )}

          {!loading &&
            localMatches.length === 0 &&
            onlineSongs.length === 0 &&
            onlinePodcasts.length === 0 && (
              <div className="py-16 text-center rounded-2xl border border-white/[0.06] bg-white/[0.02]">
                <Music className="w-8 h-8 text-zinc-500 mx-auto mb-3" />
                <p className="text-sm font-medium text-zinc-300">
                  No results found for &ldquo;{trimmed}&rdquo;
                </p>
                <p className="text-xs text-zinc-500 mt-1">
                  Try another artist name, track title, or genre keyword.
                </p>
              </div>
            )}
        </div>
      )}
    </div>
  );
};
