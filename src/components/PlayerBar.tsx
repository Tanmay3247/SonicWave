import React from 'react';
import {
  ChevronDown,
  Compass,
  HardDrive,
  Heart,
  Home,
  Library,
  ListMusic,
  Loader2,
  Pause,
  Play,
  Repeat,
  Repeat1,
  Search,
  Shuffle,
  SkipBack,
  SkipForward,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { useSonicWave } from '../context/SonicWaveContext';
import { NavSection } from '../types/music';
import { ArtworkImage, formatDuration } from './ArtworkImage';

const MOBILE_TABS: { id: NavSection; label: string; icon: React.ComponentType<{ className?: string }> }[] = [
  { id: 'home', label: 'Home', icon: Home },
  { id: 'search', label: 'Search', icon: Search },
  { id: 'explore', label: 'Explore', icon: Compass },
  { id: 'library', label: 'Library', icon: Library },
  { id: 'drive', label: 'Drive', icon: HardDrive },
];

export const PlayerBar: React.FC = () => {
  const {
    currentTrack,
    isPlaying,
    isBuffering,
    currentTime,
    duration,
    volume,
    isMuted,
    shuffle,
    repeatMode,
    likedTrackIds,
    queuePanelOpen,
    setQueuePanelOpen,
    mobileExpandedPlayer,
    setMobileExpandedPlayer,
    activeSection,
    setActiveSection,
    togglePlay,
    playNext,
    playPrevious,
    seekTo,
    setVolume,
    toggleMute,
    toggleShuffle,
    cycleRepeat,
    toggleLikeTrack,
  } = useSonicWave();

  const isLiked = currentTrack ? likedTrackIds.includes(currentTrack.id) : false;
  const progressPct = duration > 0 ? Math.min(100, (currentTime / duration) * 100) : 0;

  return (
    <>
      {/* Desktop Persistent Bottom Player Bar */}
      <footer className="hidden lg:flex items-center justify-between gap-6 h-22 px-5 bg-[#0b0b0f]/95 backdrop-blur-xl border-t border-white/[0.08] shrink-0 z-30">
        {/* Left: Current Track */}
        <div className="flex items-center gap-3.5 w-72 min-w-0">
          {currentTrack ? (
            <>
              <ArtworkImage
                src={currentTrack.coverUrl}
                alt={currentTrack.title}
                className="w-13 h-13"
              />
              <div className="min-w-0 flex-1">
                <div className="text-sm font-semibold text-white truncate">
                  {currentTrack.title}
                </div>
                <div className="text-xs text-zinc-400 truncate mt-0.5">
                  {currentTrack.artistName}
                  <span aria-hidden="true"> · </span>
                  <span className="text-zinc-500">{currentTrack.genre}</span>
                </div>
              </div>
              <button
                type="button"
                onClick={() => void toggleLikeTrack(currentTrack)}
                aria-label={isLiked ? 'Unlike current track' : 'Like current track'}
                title="Like (Ctrl+L)"
                className={`p-2 rounded-lg transition-colors shrink-0 ${
                  isLiked
                    ? 'text-emerald-400 hover:bg-emerald-500/10'
                    : 'text-zinc-400 hover:text-white hover:bg-white/[0.06]'
                }`}
              >
                <Heart className={`w-4 h-4 ${isLiked ? 'fill-emerald-400' : ''}`} />
              </button>
            </>
          ) : (
            <div className="text-xs text-zinc-500">Select a track to play</div>
          )}
        </div>

        {/* Center: Controls & Seekable Progress */}
        <div className="flex flex-col items-center gap-1.5 flex-1 max-w-2xl">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={toggleShuffle}
              aria-label="Toggle shuffle"
              title="Shuffle"
              className={`p-2 rounded-lg transition-colors ${
                shuffle ? 'text-emerald-400' : 'text-zinc-400 hover:text-white'
              }`}
            >
              <Shuffle className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={() => void playPrevious()}
              aria-label="Previous track"
              title="Previous (Ctrl+B)"
              className="p-2 rounded-lg text-zinc-300 hover:text-white transition-colors"
            >
              <SkipBack className="w-4 h-4 fill-current" />
            </button>
            <button
              type="button"
              onClick={() => void togglePlay()}
              aria-label={isPlaying ? 'Pause' : 'Play'}
              title="Play/Pause (Space or Ctrl+P)"
              className="w-10 h-10 rounded-full bg-emerald-500 text-zinc-950 flex items-center justify-center hover:bg-emerald-400 hover:scale-105 transition-transform shadow-lg shadow-emerald-500/20"
            >
              {isBuffering ? (
                <Loader2 className="w-4 h-4 animate-spin" />
              ) : isPlaying ? (
                <Pause className="w-4 h-4 fill-zinc-950" />
              ) : (
                <Play className="w-4 h-4 fill-zinc-950 ml-0.5" />
              )}
            </button>
            <button
              type="button"
              onClick={() => void playNext()}
              aria-label="Next track"
              title="Next (Ctrl+N)"
              className="p-2 rounded-lg text-zinc-300 hover:text-white transition-colors"
            >
              <SkipForward className="w-4 h-4 fill-current" />
            </button>
            <button
              type="button"
              onClick={cycleRepeat}
              aria-label={`Repeat mode: ${repeatMode}`}
              title={`Repeat: ${repeatMode}`}
              className={`p-2 rounded-lg transition-colors ${
                repeatMode !== 'off' ? 'text-violet-400' : 'text-zinc-400 hover:text-white'
              }`}
            >
              {repeatMode === 'one' ? (
                <Repeat1 className="w-4 h-4" />
              ) : (
                <Repeat className="w-4 h-4" />
              )}
            </button>
          </div>

          <div className="w-full flex items-center gap-3">
            <span className="font-mono-nums text-[11px] text-zinc-400 w-10 text-right">
              {formatDuration(currentTime)}
            </span>
            <input
              type="range"
              min={0}
              max={duration || 100}
              step={0.25}
              value={currentTime}
              onChange={(e) => seekTo(Number(e.target.value))}
              aria-label="Seek playback position"
              style={{
                background: `linear-gradient(to right, #10b981 ${progressPct}%, rgba(255,255,255,0.12) ${progressPct}%)`,
              }}
              className="flex-1 h-1.5 rounded-full appearance-none cursor-pointer accent-emerald-400"
            />
            <span className="font-mono-nums text-[11px] text-zinc-400 w-10">
              {formatDuration(duration)}
            </span>
          </div>
        </div>

        {/* Right: Volume & Queue */}
        <div className="flex items-center justify-end gap-3 w-64 shrink-0">
          <button
            type="button"
            onClick={() => setQueuePanelOpen((v) => !v)}
            aria-label="Toggle queue"
            className={`p-2 rounded-lg transition-colors ${
              queuePanelOpen ? 'text-emerald-400' : 'text-zinc-400 hover:text-white'
            }`}
          >
            <ListMusic className="w-4 h-4" />
          </button>
          <button
            type="button"
            onClick={toggleMute}
            aria-label={isMuted ? 'Unmute' : 'Mute'}
            title="Mute/Unmute (Ctrl+M)"
            className="p-2 rounded-lg text-zinc-400 hover:text-white transition-colors"
          >
            {isMuted || volume === 0 ? (
              <VolumeX className="w-4 h-4 text-rose-400" />
            ) : (
              <Volume2 className="w-4 h-4" />
            )}
          </button>
          <input
            type="range"
            min={0}
            max={1}
            step={0.02}
            value={isMuted ? 0 : volume}
            onChange={(e) => setVolume(Number(e.target.value))}
            aria-label="Volume"
            className="w-24 h-1.5 rounded-full appearance-none bg-white/15 cursor-pointer accent-emerald-400"
          />
        </div>
      </footer>

      {/* Mobile Floating Mini-Player + Bottom Nav Bar */}
      <div className="lg:hidden fixed bottom-0 inset-x-0 z-30 bg-[#0b0b0f]/95 backdrop-blur-xl border-t border-white/[0.08]">
        {currentTrack && (
          <div className="relative px-3 py-2 flex items-center gap-3 border-b border-white/[0.06]">
            {/* Thin progress indicator */}
            <div
              className="absolute top-0 left-0 h-0.5 bg-emerald-500 transition-all"
              style={{ width: `${progressPct}%` }}
            />
            <button
              type="button"
              onClick={() => setMobileExpandedPlayer(true)}
              className="flex items-center gap-2.5 min-w-0 flex-1 text-left"
            >
              <ArtworkImage
                src={currentTrack.coverUrl}
                alt={currentTrack.title}
                className="w-10 h-10"
              />
              <div className="min-w-0 flex-1">
                <div className="text-xs font-semibold text-white truncate">
                  {currentTrack.title}
                </div>
                <div className="text-[11px] text-zinc-400 truncate">
                  {currentTrack.artistName}
                </div>
              </div>
            </button>
            <button
              type="button"
              onClick={() => void toggleLikeTrack(currentTrack)}
              aria-label="Like"
              className={`p-2 rounded-lg ${isLiked ? 'text-emerald-400' : 'text-zinc-400'}`}
            >
              <Heart className={`w-4 h-4 ${isLiked ? 'fill-emerald-400' : ''}`} />
            </button>
            <button
              type="button"
              onClick={() => void togglePlay()}
              aria-label={isPlaying ? 'Pause' : 'Play'}
              className="w-9 h-9 rounded-full bg-emerald-500 text-zinc-950 flex items-center justify-center shrink-0"
            >
              {isBuffering ? (
                <Loader2 className="w-4 h-4 animate-spin" />
              ) : isPlaying ? (
                <Pause className="w-4 h-4 fill-zinc-950" />
              ) : (
                <Play className="w-4 h-4 fill-zinc-950 ml-0.5" />
              )}
            </button>
          </div>
        )}

        <nav aria-label="Mobile navigation" className="grid grid-cols-5 h-13">
          {MOBILE_TABS.map((tab) => {
            const Icon = tab.icon;
            const active = activeSection === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActiveSection(tab.id)}
                className={`flex flex-col items-center justify-center gap-0.5 text-[11px] font-medium ${
                  active ? 'text-emerald-400' : 'text-zinc-400'
                }`}
              >
                <Icon className="w-4 h-4" />
                <span>{tab.label}</span>
              </button>
            );
          })}
        </nav>
      </div>

      {/* Mobile Expandable Full-Screen Player */}
      {mobileExpandedPlayer && currentTrack && (
        <div className="lg:hidden fixed inset-0 z-50 bg-gradient-to-b from-zinc-900 via-[#09090b] to-black flex flex-col p-6 justify-between overflow-y-auto">
          <div className="flex items-center justify-between">
            <button
              type="button"
              onClick={() => setMobileExpandedPlayer(false)}
              aria-label="Collapse player"
              className="p-2 rounded-xl bg-white/[0.06] text-zinc-200"
            >
              <ChevronDown className="w-5 h-5" />
            </button>
            <div className="text-xs font-medium text-zinc-400 truncate max-w-[200px]">
              {currentTrack.albumTitle}
            </div>
            <button
              type="button"
              onClick={() => void toggleLikeTrack(currentTrack)}
              aria-label="Like track"
              className={`p-2 rounded-xl ${isLiked ? 'text-emerald-400' : 'text-zinc-400'}`}
            >
              <Heart className={`w-5 h-5 ${isLiked ? 'fill-emerald-400' : ''}`} />
            </button>
          </div>

          <div className="my-6 flex justify-center">
            <ArtworkImage
              src={currentTrack.coverUrl}
              alt={currentTrack.title}
              className="w-72 h-72 shadow-2xl"
              rounded="rounded-2xl"
            />
          </div>

          <div className="space-y-6">
            <div>
              <h2 className="font-display text-2xl font-bold text-white truncate">
                {currentTrack.title}
              </h2>
              <p className="text-sm text-zinc-400 mt-1 truncate">
                {currentTrack.artistName} · {currentTrack.genre}
              </p>
            </div>

            <div className="space-y-2">
              <input
                type="range"
                min={0}
                max={duration || 100}
                step={0.25}
                value={currentTime}
                onChange={(e) => seekTo(Number(e.target.value))}
                style={{
                  background: `linear-gradient(to right, #10b981 ${progressPct}%, rgba(255,255,255,0.14) ${progressPct}%)`,
                }}
                className="w-full h-1.5 rounded-full appearance-none cursor-pointer accent-emerald-400"
              />
              <div className="flex justify-between font-mono-nums text-xs text-zinc-400">
                <span>{formatDuration(currentTime)}</span>
                <span>{formatDuration(duration)}</span>
              </div>
            </div>

            <div className="flex items-center justify-between px-2">
              <button
                type="button"
                onClick={toggleShuffle}
                className={`p-3 rounded-xl ${shuffle ? 'text-emerald-400' : 'text-zinc-400'}`}
              >
                <Shuffle className="w-5 h-5" />
              </button>
              <button
                type="button"
                onClick={() => void playPrevious()}
                className="p-3 rounded-xl text-white"
              >
                <SkipBack className="w-6 h-6 fill-white" />
              </button>
              <button
                type="button"
                onClick={() => void togglePlay()}
                className="w-16 h-16 rounded-full bg-emerald-500 text-zinc-950 flex items-center justify-center shadow-xl"
              >
                {isPlaying ? (
                  <Pause className="w-7 h-7 fill-zinc-950" />
                ) : (
                  <Play className="w-7 h-7 fill-zinc-950 ml-1" />
                )}
              </button>
              <button
                type="button"
                onClick={() => void playNext()}
                className="p-3 rounded-xl text-white"
              >
                <SkipForward className="w-6 h-6 fill-white" />
              </button>
              <button
                type="button"
                onClick={cycleRepeat}
                className={`p-3 rounded-xl ${
                  repeatMode !== 'off' ? 'text-violet-400' : 'text-zinc-400'
                }`}
              >
                {repeatMode === 'one' ? (
                  <Repeat1 className="w-5 h-5" />
                ) : (
                  <Repeat className="w-5 h-5" />
                )}
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
};
