import React, { useState } from 'react';
import {
  Check,
  CloudOff,
  Download,
  Heart,
  ListEnd,
  ListPlus,
  MoreHorizontal,
  Pause,
  Play,
  Plus,
  Trash2,
} from 'lucide-react';
import { useSonicWave } from '../context/SonicWaveContext';
import { Track } from '../types/music';
import { ArtworkImage, formatBytes, formatDuration } from './ArtworkImage';

interface TrackRowProps {
  track: Track;
  index?: number;
  contextQueue?: Track[];
  showAlbum?: boolean;
  showDownloadActions?: boolean;
  onRemoveFromPlaylist?: () => void;
}

export const TrackRow: React.FC<TrackRowProps> = ({
  track,
  index,
  contextQueue,
  showAlbum = true,
  showDownloadActions = true,
  onRemoveFromPlaylist,
}) => {
  const {
    currentTrack,
    isPlaying,
    playTrack,
    togglePlay,
    likedTrackIds,
    toggleLikeTrack,
    addToQueue,
    playNextInQueue,
    playlists,
    addTrackToPlaylist,
    offlineEntries,
    downloadingTrackIds,
    downloadTrackOffline,
    removeTrackOffline,
    saveTrackToDevice,
  } = useSonicWave();

  const [menuOpen, setMenuOpen] = useState(false);

  const isCurrent = currentTrack?.id === track.id;
  const isLiked = likedTrackIds.includes(track.id);
  const isOffline = Boolean(offlineEntries[track.id]);
  const isDownloading = Boolean(downloadingTrackIds[track.id]);

  const handlePlayClick = () => {
    if (isCurrent) {
      void togglePlay();
    } else {
      void playTrack(track, contextQueue);
    }
  };

  return (
    <div
      className={`group relative flex items-center gap-3 px-3 py-2.5 rounded-xl transition-colors duration-150 ${
        isCurrent
          ? 'bg-emerald-500/10 border border-emerald-500/25'
          : 'hover:bg-white/[0.04] border border-transparent'
      }`}
    >
      {/* Index / Play button */}
      <button
        type="button"
        onClick={handlePlayClick}
        aria-label={isCurrent && isPlaying ? `Pause ${track.title}` : `Play ${track.title}`}
        className="w-8 h-8 flex items-center justify-center rounded-lg text-zinc-400 hover:text-white shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500"
      >
        {isCurrent && isPlaying ? (
          <Pause className="w-4 h-4 text-emerald-400 fill-emerald-400" />
        ) : (
          <>
            {typeof index === 'number' ? (
              <span
                className={`font-mono-nums text-xs group-hover:hidden ${
                  isCurrent ? 'text-emerald-400 font-semibold' : 'text-zinc-500'
                }`}
              >
                {String(index + 1).padStart(2, '0')}
              </span>
            ) : null}
            <Play
              className={`w-4 h-4 ${
                typeof index === 'number' ? 'hidden group-hover:block' : 'block'
              } ${isCurrent ? 'text-emerald-400 fill-emerald-400' : 'text-zinc-100 fill-zinc-100'}`}
            />
          </>
        )}
      </button>

      {/* Cover & Primary Metadata */}
      <div
        onClick={handlePlayClick}
        className="flex items-center gap-3 min-w-0 flex-1 cursor-pointer"
      >
        <ArtworkImage src={track.coverUrl} alt={track.title} className="w-11 h-11" />
        <div className="min-w-0 flex-1">
          <div
            className={`text-sm font-medium truncate ${
              isCurrent ? 'text-emerald-400' : 'text-zinc-100'
            }`}
          >
            {track.title}
          </div>
          <div className="flex items-center gap-1.5 text-xs text-zinc-400 truncate mt-0.5">
            <span className="truncate">{track.artistName}</span>
            <span aria-hidden="true">·</span>
            <span className="text-zinc-500 shrink-0">
              {track.source === 'drive'
                ? `Drive ${track.genre}`
                : track.source === 'itunes'
                  ? 'iTunes Preview'
                  : track.source === 'podcast'
                    ? 'Podcast'
                    : track.genre}
            </span>
            {track.fileSizeBytes ? (
              <>
                <span aria-hidden="true">·</span>
                <span className="font-mono-nums text-zinc-500 shrink-0">
                  {formatBytes(track.fileSizeBytes)}
                </span>
              </>
            ) : null}
          </div>
        </div>
      </div>

      {/* Album column (desktop) */}
      {showAlbum && (
        <div className="hidden lg:block w-48 text-xs text-zinc-400 truncate">
          {track.albumTitle}
        </div>
      )}

      {/* Action buttons */}
      <div className="flex items-center gap-1 shrink-0">
        {showDownloadActions && (
          <>
            <button
              type="button"
              disabled={isDownloading}
              onClick={() =>
                isOffline ? void removeTrackOffline(track.id) : void downloadTrackOffline(track)
              }
              title={isOffline ? 'Cached offline (click to remove)' : 'Save for offline playback'}
              className={`p-2 rounded-lg transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500 ${
                isOffline
                  ? 'text-emerald-400 hover:bg-emerald-500/10'
                  : 'text-zinc-400 hover:text-zinc-100 hover:bg-white/[0.06]'
              } ${isDownloading ? 'opacity-50' : ''}`}
            >
              {isOffline ? <Check className="w-4 h-4" /> : <Download className="w-4 h-4" />}
            </button>
          </>
        )}

        <button
          type="button"
          onClick={() => void toggleLikeTrack(track)}
          aria-label={isLiked ? `Unlike ${track.title}` : `Like ${track.title}`}
          className={`p-2 rounded-lg transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500 ${
            isLiked
              ? 'text-emerald-400 hover:bg-emerald-500/10'
              : 'text-zinc-400 hover:text-zinc-100 hover:bg-white/[0.06]'
          }`}
        >
          <Heart className={`w-4 h-4 ${isLiked ? 'fill-emerald-400' : ''}`} />
        </button>

        <span className="font-mono-nums text-xs text-zinc-400 w-11 text-right hidden sm:inline-block">
          {formatDuration(track.durationSec)}
        </span>

        {/* Context menu */}
        <div className="relative">
          <button
            type="button"
            onClick={() => setMenuOpen((v) => !v)}
            aria-label={`More actions for ${track.title}`}
            className="p-2 rounded-lg text-zinc-400 hover:text-zinc-100 hover:bg-white/[0.06] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500"
          >
            <MoreHorizontal className="w-4 h-4" />
          </button>

          {menuOpen && (
            <>
              <div
                className="fixed inset-0 z-30"
                onClick={() => setMenuOpen(false)}
              />
              <div className="absolute right-0 top-full mt-1 w-56 rounded-xl bg-zinc-900 border border-white/10 shadow-2xl py-1.5 z-40 text-xs">
                <button
                  type="button"
                  onClick={() => {
                    playNextInQueue(track);
                    setMenuOpen(false);
                  }}
                  className="w-full flex items-center gap-2.5 px-3 py-2 text-zinc-200 hover:bg-white/[0.07] text-left"
                >
                  <ListEnd className="w-3.5 h-3.5 text-emerald-400" />
                  Play next in queue
                </button>
                <button
                  type="button"
                  onClick={() => {
                    addToQueue(track);
                    setMenuOpen(false);
                  }}
                  className="w-full flex items-center gap-2.5 px-3 py-2 text-zinc-200 hover:bg-white/[0.07] text-left"
                >
                  <ListPlus className="w-3.5 h-3.5 text-zinc-400" />
                  Add to queue
                </button>
                <button
                  type="button"
                  onClick={() => {
                    void saveTrackToDevice(track);
                    setMenuOpen(false);
                  }}
                  className="w-full flex items-center gap-2.5 px-3 py-2 text-zinc-200 hover:bg-white/[0.07] text-left"
                >
                  <Download className="w-3.5 h-3.5 text-violet-400" />
                  Save audio file to device
                </button>
                {isOffline && (
                  <button
                    type="button"
                    onClick={() => {
                      void removeTrackOffline(track.id);
                      setMenuOpen(false);
                    }}
                    className="w-full flex items-center gap-2.5 px-3 py-2 text-zinc-200 hover:bg-white/[0.07] text-left"
                  >
                    <CloudOff className="w-3.5 h-3.5 text-zinc-400" />
                    Remove offline cache
                  </button>
                )}

                {playlists.length > 0 && (
                  <div className="border-t border-white/10 mt-1 pt-1">
                    <div className="px-3 py-1 text-[11px] text-zinc-500">Add to playlist</div>
                    {playlists.slice(0, 6).map((pl) => (
                      <button
                        key={pl.id}
                        type="button"
                        onClick={() => {
                          void addTrackToPlaylist(pl.id, track);
                          setMenuOpen(false);
                        }}
                        className="w-full flex items-center gap-2 px-3 py-1.5 text-zinc-200 hover:bg-white/[0.07] text-left truncate"
                      >
                        <Plus className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
                        <span className="truncate">{pl.name}</span>
                      </button>
                    ))}
                  </div>
                )}

                {onRemoveFromPlaylist && (
                  <button
                    type="button"
                    onClick={() => {
                      onRemoveFromPlaylist();
                      setMenuOpen(false);
                    }}
                    className="w-full flex items-center gap-2.5 px-3 py-2 text-rose-400 hover:bg-rose-500/10 text-left border-t border-white/10 mt-1"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                    Remove from playlist
                  </button>
                )}
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  );
};
