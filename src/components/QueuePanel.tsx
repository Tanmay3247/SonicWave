import React from 'react';
import { ListX, Pause, Play, X } from 'lucide-react';
import { useSonicWave } from '../context/SonicWaveContext';
import { ArtworkImage, formatDuration } from './ArtworkImage';

export const QueuePanel: React.FC = () => {
  const {
    queuePanelOpen,
    setQueuePanelOpen,
    queue,
    queueIndex,
    currentTrack,
    isPlaying,
    togglePlay,
    jumpToQueueIndex,
    removeFromQueue,
    clearQueue,
  } = useSonicWave();

  if (!queuePanelOpen) return null;

  return (
    <aside className="hidden xl:flex flex-col w-80 shrink-0 bg-[#0c0c10] border-l border-white/[0.06] h-full overflow-hidden">
      <div className="px-4 py-3.5 border-b border-white/[0.06] flex items-center justify-between">
        <h2 className="font-display text-sm font-semibold text-white">Play Queue</h2>
        <div className="flex items-center gap-1">
          {queue.length > 1 && (
            <button
              type="button"
              onClick={clearQueue}
              title="Clear upcoming queue"
              className="p-1.5 rounded-lg text-zinc-400 hover:text-white hover:bg-white/[0.06] text-xs"
            >
              <ListX className="w-4 h-4" />
            </button>
          )}
          <button
            type="button"
            onClick={() => setQueuePanelOpen(false)}
            aria-label="Close queue panel"
            className="p-1.5 rounded-lg text-zinc-400 hover:text-white hover:bg-white/[0.06]"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      </div>

      <div className="flex-1 overflow-y-auto p-4 space-y-5">
        {currentTrack && (
          <div>
            <div className="text-xs font-semibold text-zinc-500 mb-2.5">Now Playing</div>
            <div className="p-3 rounded-xl bg-white/[0.04] border border-white/[0.08] flex items-center gap-3">
              <ArtworkImage src={currentTrack.coverUrl} alt={currentTrack.title} className="w-12 h-12" />
              <div className="min-w-0 flex-1">
                <div className="text-sm font-semibold text-emerald-400 truncate">
                  {currentTrack.title}
                </div>
                <div className="text-xs text-zinc-400 truncate">{currentTrack.artistName}</div>
              </div>
              <button
                type="button"
                onClick={() => void togglePlay()}
                aria-label={isPlaying ? 'Pause' : 'Play'}
                className="w-8 h-8 rounded-lg bg-emerald-500 text-zinc-950 flex items-center justify-center shrink-0 hover:bg-emerald-400"
              >
                {isPlaying ? (
                  <Pause className="w-4 h-4 fill-zinc-950" />
                ) : (
                  <Play className="w-4 h-4 fill-zinc-950 ml-0.5" />
                )}
              </button>
            </div>
          </div>
        )}

        <div>
          <div className="flex items-center justify-between mb-2.5">
            <span className="text-xs font-semibold text-zinc-500">Next in Queue</span>
            <span className="font-mono-nums text-xs text-zinc-500">{queue.length} tracks</span>
          </div>
          <div className="space-y-1">
            {queue.map((track, idx) => {
              const isCurrent = idx === queueIndex;
              return (
                <div
                  key={`${track.id}_${idx}`}
                  className={`group flex items-center gap-2.5 p-2 rounded-xl transition-colors ${
                    isCurrent
                      ? 'bg-emerald-500/10 text-emerald-300'
                      : 'hover:bg-white/[0.04] text-zinc-200'
                  }`}
                >
                  <button
                    type="button"
                    onClick={() => void jumpToQueueIndex(idx)}
                    className="flex items-center gap-2.5 min-w-0 flex-1 text-left"
                  >
                    <ArtworkImage src={track.coverUrl} alt={track.title} className="w-9 h-9" />
                    <div className="min-w-0 flex-1">
                      <div
                        className={`text-xs font-medium truncate ${
                          isCurrent ? 'text-emerald-400' : 'text-zinc-100'
                        }`}
                      >
                        {track.title}
                      </div>
                      <div className="text-[11px] text-zinc-400 truncate">{track.artistName}</div>
                    </div>
                  </button>
                  <span className="font-mono-nums text-[11px] text-zinc-500 shrink-0">
                    {formatDuration(track.durationSec)}
                  </span>
                  {queue.length > 1 && (
                    <button
                      type="button"
                      onClick={() => removeFromQueue(idx)}
                      aria-label={`Remove ${track.title} from queue`}
                      className="opacity-0 group-hover:opacity-100 p-1 rounded-md text-zinc-500 hover:text-rose-400 transition-opacity"
                    >
                      <X className="w-3.5 h-3.5" />
                    </button>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </aside>
  );
};
