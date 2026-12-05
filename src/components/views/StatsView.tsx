import React, { useMemo, useState } from 'react';
import { BarChart3, Calendar, Flame, RotateCcw, TrendingUp } from 'lucide-react';
import { getDateKey, useSonicWave } from '../../context/SonicWaveContext';
import { formatListeningDuration } from '../ArtworkImage';

function shiftDateKey(daysAgo: number): string {
  const d = new Date();
  d.setDate(d.getDate() - daysAgo);
  return getDateKey(d);
}

function getWeekdayShort(dateKey: string): string {
  const [y, m, d] = dateKey.split('-').map(Number);
  const dt = new Date(y, (m || 1) - 1, d || 1);
  return dt.toLocaleDateString('en-US', { weekday: 'short' });
}

export const StatsView: React.FC = () => {
  const { listeningDays, genreMs, artistMs, resetListeningStats } = useSonicWave();
  const [confirmReset, setConfirmReset] = useState(false);

  const metrics = useMemo(() => {
    const todayKey = getDateKey();
    const yesterdayKey = shiftDateKey(1);

    const todayMs = listeningDays[todayKey]?.listeningMs || 0;
    const lastDayMs = listeningDays[yesterdayKey]?.listeningMs || 0;

    let lastWeekMs = 0;
    for (let i = 0; i < 7; i++) {
      lastWeekMs += listeningDays[shiftDateKey(i)]?.listeningMs || 0;
    }

    let lastMonthMs = 0;
    for (let i = 0; i < 30; i++) {
      lastMonthMs += listeningDays[shiftDateKey(i)]?.listeningMs || 0;
    }

    let lastYearMs = 0;
    for (let i = 0; i < 365; i++) {
      lastYearMs += listeningDays[shiftDateKey(i)]?.listeningMs || 0;
    }

    let allTimeMs = 0;
    let totalTracksPlayed = 0;
    let activeDays = 0;
    for (const day of Object.values(listeningDays)) {
      allTimeMs += day.listeningMs || 0;
      totalTracksPlayed += day.tracksPlayed || 0;
      if ((day.listeningMs || 0) > 0) activeDays++;
    }

    // Active Streak (consecutive days ending today or yesterday)
    let streak = 0;
    const startOffset = todayMs > 0 ? 0 : 1;
    for (let i = startOffset; i < 365; i++) {
      const k = shiftDateKey(i);
      if ((listeningDays[k]?.listeningMs || 0) > 0) {
        streak++;
      } else {
        break;
      }
    }

    const dailyAvgMs = activeDays > 0 ? Math.round(allTimeMs / activeDays) : 0;

    // 7-day chart series
    const chartDays = Array.from({ length: 7 }, (_, idx) => {
      const daysAgo = 6 - idx;
      const key = shiftDateKey(daysAgo);
      return {
        key,
        label: daysAgo === 0 ? 'Today' : getWeekdayShort(key),
        ms: listeningDays[key]?.listeningMs || 0,
        tracks: listeningDays[key]?.tracksPlayed || 0,
      };
    });
    const maxChartMs = Math.max(60000, ...chartDays.map((c) => c.ms));

    const topGenres = Object.entries(genreMs)
      .sort((a, b) => b[1] - a[1])
      .slice(0, 5);
    const maxGenreMs = Math.max(1000, topGenres[0]?.[1] || 1000);

    const topArtists = Object.entries(artistMs)
      .sort((a, b) => b[1] - a[1])
      .slice(0, 5);
    const maxArtistMs = Math.max(1000, topArtists[0]?.[1] || 1000);

    return {
      todayMs,
      lastDayMs,
      lastWeekMs,
      lastMonthMs,
      lastYearMs,
      allTimeMs,
      totalTracksPlayed,
      streak,
      dailyAvgMs,
      chartDays,
      maxChartMs,
      topGenres,
      maxGenreMs,
      topArtists,
      maxArtistMs,
    };
  }, [artistMs, genreMs, listeningDays]);

  const timeCards = [
    { label: 'Today', value: formatListeningDuration(metrics.todayMs), accent: 'text-emerald-400' },
    { label: 'Last Day', value: formatListeningDuration(metrics.lastDayMs), accent: 'text-zinc-100' },
    { label: 'Last Week', value: formatListeningDuration(metrics.lastWeekMs), accent: 'text-zinc-100' },
    { label: 'Last Month', value: formatListeningDuration(metrics.lastMonthMs), accent: 'text-zinc-100' },
    { label: 'Last Year', value: formatListeningDuration(metrics.lastYearMs), accent: 'text-zinc-100' },
    { label: 'All Time', value: formatListeningDuration(metrics.allTimeMs), accent: 'text-violet-400' },
  ];

  return (
    <div className="space-y-8 pb-8">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="font-display text-2xl sm:text-3xl font-bold text-white">
            Listening Stats
          </h2>
          <p className="text-sm text-zinc-400 mt-1">
            Real-time playback duration tracked live as audio plays and synced per day.
          </p>
        </div>
        <button
          type="button"
          onClick={() => setConfirmReset(true)}
          className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-white/[0.05] hover:bg-rose-500/15 border border-white/[0.08] text-xs font-medium text-zinc-300 hover:text-rose-300 transition-colors w-fit"
        >
          <RotateCcw className="w-3.5 h-3.5" />
          Reset Stats
        </button>
      </div>

      {/* 6 Duration Cards */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
        {timeCards.map((card) => (
          <div
            key={card.label}
            className="p-4 rounded-2xl bg-white/[0.03] border border-white/[0.07]"
          >
            <div className="text-xs text-zinc-400">{card.label}</div>
            <div className={`font-mono-nums text-2xl font-bold mt-2 ${card.accent}`}>
              {card.value}
            </div>
          </div>
        ))}
      </div>

      {/* Streak, Daily Average, Total Plays */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="p-5 rounded-2xl bg-white/[0.03] border border-white/[0.07] flex items-center gap-4">
          <div className="w-11 h-11 rounded-xl bg-emerald-500/15 flex items-center justify-center shrink-0">
            <Flame className="w-5 h-5 text-emerald-400" />
          </div>
          <div>
            <div className="text-xs text-zinc-400">Active Streak</div>
            <div className="font-mono-nums text-xl font-bold text-white mt-0.5">
              {metrics.streak} {metrics.streak === 1 ? 'day' : 'days'}
            </div>
          </div>
        </div>

        <div className="p-5 rounded-2xl bg-white/[0.03] border border-white/[0.07] flex items-center gap-4">
          <div className="w-11 h-11 rounded-xl bg-violet-500/15 flex items-center justify-center shrink-0">
            <Calendar className="w-5 h-5 text-violet-400" />
          </div>
          <div>
            <div className="text-xs text-zinc-400">Daily Average</div>
            <div className="font-mono-nums text-xl font-bold text-white mt-0.5">
              {formatListeningDuration(metrics.dailyAvgMs)}
            </div>
          </div>
        </div>

        <div className="p-5 rounded-2xl bg-white/[0.03] border border-white/[0.07] flex items-center gap-4">
          <div className="w-11 h-11 rounded-xl bg-emerald-500/15 flex items-center justify-center shrink-0">
            <TrendingUp className="w-5 h-5 text-emerald-400" />
          </div>
          <div>
            <div className="text-xs text-zinc-400">Tracks Played</div>
            <div className="font-mono-nums text-xl font-bold text-white mt-0.5">
              {metrics.totalTracksPlayed}
            </div>
          </div>
        </div>
      </div>

      {/* 7-Day Activity Bar Chart */}
      <section className="p-6 rounded-2xl bg-white/[0.03] border border-white/[0.07]">
        <div className="flex items-center justify-between mb-6">
          <div className="flex items-center gap-2">
            <BarChart3 className="w-4 h-4 text-emerald-400" />
            <h3 className="font-display text-lg font-bold text-white">7-Day Activity</h3>
          </div>
          <span className="font-mono-nums text-xs text-zinc-400">
            Weekly total: {formatListeningDuration(metrics.lastWeekMs)}
          </span>
        </div>

        <div className="grid grid-cols-7 gap-3 items-end h-48 pt-6">
          {metrics.chartDays.map((day, idx) => {
            const pct = Math.max(4, Math.round((day.ms / metrics.maxChartMs) * 100));
            const isToday = idx === 6;
            return (
              <div key={day.key} className="flex flex-col items-center gap-2 h-full justify-end">
                <div className="font-mono-nums text-[11px] text-zinc-400">
                  {day.ms > 0 ? formatListeningDuration(day.ms) : '0m'}
                </div>
                <div className="w-full max-w-[44px] flex-1 flex items-end">
                  <div
                    title={`${day.key}: ${formatListeningDuration(day.ms)} (${day.tracks} tracks)`}
                    style={{ height: `${pct}%` }}
                    className={`w-full rounded-t-xl transition-all duration-300 ${
                      isToday
                        ? 'bg-gradient-to-t from-emerald-600 to-emerald-400'
                        : day.ms > 0
                          ? 'bg-gradient-to-t from-violet-600/70 to-emerald-500/70'
                          : 'bg-white/[0.06]'
                    }`}
                  />
                </div>
                <div
                  className={`text-xs font-medium ${
                    isToday ? 'text-emerald-400' : 'text-zinc-400'
                  }`}
                >
                  {day.label}
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {/* Top Genres & Top Artists */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <section className="p-6 rounded-2xl bg-white/[0.03] border border-white/[0.07]">
          <h3 className="font-display text-lg font-bold text-white mb-4">Top Genres</h3>
          {metrics.topGenres.length === 0 ? (
            <p className="text-xs text-zinc-500">
              Play tracks to build your real-time genre distribution.
            </p>
          ) : (
            <div className="space-y-3.5">
              {metrics.topGenres.map(([genre, ms]) => {
                const widthPct = Math.max(8, Math.round((ms / metrics.maxGenreMs) * 100));
                return (
                  <div key={genre} className="space-y-1.5">
                    <div className="flex items-center justify-between text-xs">
                      <span className="font-medium text-zinc-200">{genre}</span>
                      <span className="font-mono-nums text-zinc-400">
                        {formatListeningDuration(ms)}
                      </span>
                    </div>
                    <div className="h-2 rounded-full bg-white/[0.06] overflow-hidden">
                      <div
                        style={{ width: `${widthPct}%` }}
                        className="h-full rounded-full bg-gradient-to-r from-emerald-500 to-violet-500"
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </section>

        <section className="p-6 rounded-2xl bg-white/[0.03] border border-white/[0.07]">
          <h3 className="font-display text-lg font-bold text-white mb-4">Top Artists</h3>
          {metrics.topArtists.length === 0 ? (
            <p className="text-xs text-zinc-500">
              Play tracks to track your most-listened artists.
            </p>
          ) : (
            <div className="space-y-3.5">
              {metrics.topArtists.map(([artist, ms]) => {
                const widthPct = Math.max(8, Math.round((ms / metrics.maxArtistMs) * 100));
                return (
                  <div key={artist} className="space-y-1.5">
                    <div className="flex items-center justify-between text-xs">
                      <span className="font-medium text-zinc-200">{artist}</span>
                      <span className="font-mono-nums text-zinc-400">
                        {formatListeningDuration(ms)}
                      </span>
                    </div>
                    <div className="h-2 rounded-full bg-white/[0.06] overflow-hidden">
                      <div
                        style={{ width: `${widthPct}%` }}
                        className="h-full rounded-full bg-gradient-to-r from-violet-500 to-emerald-400"
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </section>
      </div>

      {confirmReset && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4">
          <div className="w-full max-w-sm rounded-2xl bg-zinc-900 border border-white/10 p-6 space-y-4">
            <h3 className="text-lg font-semibold text-white">Reset listening stats?</h3>
            <p className="text-sm text-zinc-400">
              This will clear your daily listening durations, streak, and top genre/artist metrics.
            </p>
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setConfirmReset(false)}
                className="px-4 py-2 rounded-xl text-xs font-medium text-zinc-300 hover:bg-white/10"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={() => {
                  void resetListeningStats();
                  setConfirmReset(false);
                }}
                className="px-4 py-2 rounded-xl bg-rose-500 text-white text-xs font-semibold hover:bg-rose-400"
              >
                Reset All Stats
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
