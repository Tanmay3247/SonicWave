import React, { useEffect, useMemo, useState } from 'react';
import { HardDrive, Loader2, Play, RefreshCw, Search } from 'lucide-react';
import { useSonicWave } from '../../context/SonicWaveContext';
import { GoogleLogoSvg } from '../ArtworkImage';
import { TrackRow } from '../TrackRow';

type FormatFilter = 'ALL' | 'MP3' | 'FLAC' | 'M4A' | 'WAV' | 'OGG';

export const DriveView: React.FC = () => {
  const {
    user,
    hasDriveToken,
    driveTracks,
    driveLoading,
    driveError,
    refreshDriveFiles,
    signInGoogle,
    playQueue,
  } = useSonicWave();

  const [filterText, setFilterText] = useState('');
  const [formatFilter, setFormatFilter] = useState<FormatFilter>('ALL');

  useEffect(() => {
    if (hasDriveToken && driveTracks.length === 0 && !driveLoading && !driveError) {
      void refreshDriveFiles();
    }
  }, [hasDriveToken, driveTracks.length, driveLoading, driveError, refreshDriveFiles]);

  const filteredDriveTracks = useMemo(() => {
    return driveTracks.filter((t) => {
      const matchesFormat = formatFilter === 'ALL' || t.genre.toUpperCase() === formatFilter;
      const q = filterText.trim().toLowerCase();
      const matchesQuery =
        !q ||
        t.title.toLowerCase().includes(q) ||
        t.artistName.toLowerCase().includes(q) ||
        t.genre.toLowerCase().includes(q);
      return matchesFormat && matchesQuery;
    });
  }, [driveTracks, filterText, formatFilter]);

  return (
    <div className="space-y-6 pb-8">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="font-display text-2xl sm:text-3xl font-bold text-white">
            Google Drive Audio
          </h2>
          <p className="text-sm text-zinc-400 mt-1">
            Stream your personal MP3, M4A, FLAC, WAV, and OGG tracks directly from your Google Drive.
          </p>
        </div>

        {hasDriveToken && (
          <div className="flex items-center gap-2.5">
            {filteredDriveTracks.length > 0 && (
              <button
                type="button"
                onClick={() => void playQueue(filteredDriveTracks, 0)}
                className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-emerald-500 text-zinc-950 text-xs font-semibold hover:bg-emerald-400 whitespace-nowrap"
              >
                <Play className="w-4 h-4 fill-zinc-950" />
                Play All ({filteredDriveTracks.length})
              </button>
            )}
            <button
              type="button"
              disabled={driveLoading}
              onClick={() => void refreshDriveFiles()}
              className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-white/[0.06] hover:bg-white/[0.1] border border-white/[0.08] text-xs font-medium text-zinc-200 whitespace-nowrap"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${driveLoading ? 'animate-spin' : ''}`} />
              Refresh Drive
            </button>
          </div>
        )}
      </div>

      {/* Connect Google Drive card when token is unavailable */}
      {!hasDriveToken ? (
        <div className="rounded-2xl bg-white/[0.03] border border-white/[0.08] p-8 max-w-xl">
          <div className="w-12 h-12 rounded-2xl bg-emerald-500/15 border border-emerald-500/25 flex items-center justify-center mb-4">
            <HardDrive className="w-6 h-6 text-emerald-400" />
          </div>
          <h3 className="font-display text-xl font-bold text-white">
            {user ? 'Reconnect Google Drive Access' : 'Connect Your Google Drive'}
          </h3>
          <p className="text-sm text-zinc-400 mt-2 leading-relaxed">
            {user
              ? 'For security, Google Drive streaming tokens are kept in memory only. Click below to authorize read-only access to your Drive audio files for this session.'
              : 'Sign in with Google to browse and stream your personal .mp3, .m4a, .flac, .wav, and .ogg audio files directly inside SonicWave.'}
          </p>
          <div className="mt-5">
            <button
              type="button"
              onClick={() => void signInGoogle()}
              className="gsi-material-button"
            >
              <div className="gsi-material-button-content-wrapper">
                <div className="gsi-material-button-icon">
                  <GoogleLogoSvg className="w-4 h-4" />
                </div>
                <span className="gsi-material-button-contents">
                  {user ? 'Authorize Google Drive' : 'Sign in with Google'}
                </span>
              </div>
            </button>
          </div>
        </div>
      ) : (
        <>
          {/* Filter controls */}
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="relative flex-1 max-w-sm">
              <Search className="w-4 h-4 text-zinc-500 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="text"
                value={filterText}
                onChange={(e) => setFilterText(e.target.value)}
                placeholder="Filter Drive files by title or artist..."
                className="w-full rounded-xl bg-white/[0.05] border border-white/[0.08] pl-10 pr-4 py-2 text-sm text-white placeholder-zinc-500 focus:outline-none focus:border-emerald-500"
              />
            </div>

            <div className="flex flex-wrap items-center gap-1 p-1 rounded-xl bg-white/[0.04] border border-white/[0.06]">
              {(['ALL', 'MP3', 'FLAC', 'M4A', 'WAV', 'OGG'] as FormatFilter[]).map((fmt) => (
                <button
                  key={fmt}
                  type="button"
                  onClick={() => setFormatFilter(fmt)}
                  className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-colors ${
                    formatFilter === fmt
                      ? 'bg-emerald-500 text-zinc-950 font-semibold'
                      : 'text-zinc-400 hover:text-white'
                  }`}
                >
                  {fmt}
                </button>
              ))}
            </div>
          </div>

          {driveError && (
            <div className="p-4 rounded-xl bg-amber-500/10 border border-amber-500/20 text-xs text-amber-300 flex items-center justify-between gap-3">
              <span>{driveError}</span>
              <button
                type="button"
                onClick={() => void signInGoogle()}
                className="px-3 py-1.5 rounded-lg bg-amber-500 text-zinc-950 font-semibold shrink-0"
              >
                Reconnect
              </button>
            </div>
          )}

          {driveLoading ? (
            <div className="py-16 flex flex-col items-center gap-3 text-sm text-zinc-400">
              <Loader2 className="w-6 h-6 animate-spin text-emerald-400" />
              <span>Scanning Google Drive for audio files...</span>
            </div>
          ) : filteredDriveTracks.length > 0 ? (
            <div className="rounded-2xl bg-white/[0.02] border border-white/[0.06] p-2">
              {filteredDriveTracks.map((track, idx) => (
                <TrackRow
                  key={track.id}
                  track={track}
                  index={idx}
                  contextQueue={filteredDriveTracks}
                />
              ))}
            </div>
          ) : (
            <div className="py-16 text-center rounded-2xl border border-white/[0.06] bg-white/[0.02]">
              <HardDrive className="w-8 h-8 text-zinc-500 mx-auto mb-3" />
              <p className="text-sm font-medium text-zinc-300">
                No matching audio files found in your Google Drive.
              </p>
              <p className="text-xs text-zinc-500 mt-1">
                Upload .mp3, .m4a, .flac, .wav, or .ogg files to Google Drive and click Refresh.
              </p>
            </div>
          )}
        </>
      )}
    </div>
  );
};
