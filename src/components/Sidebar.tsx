import React, { useState } from 'react';
import {
  BarChart3,
  Clock,
  Compass,
  Disc,
  HardDrive,
  Heart,
  Home,
  Library,
  ListMusic,
  Mic2,
  Plus,
  Radio,
  Search,
  Settings,
  X,
} from 'lucide-react';
import { useSonicWave } from '../context/SonicWaveContext';
import { NavSection } from '../types/music';
import { PWAInstallButton } from './PWAInstallButton';

interface NavItem {
  id: NavSection;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
}

const PRIMARY_NAV: NavItem[] = [
  { id: 'home', label: 'Home', icon: Home },
  { id: 'search', label: 'Search', icon: Search },
  { id: 'explore', label: 'Explore', icon: Compass },
];

const LIBRARY_NAV: NavItem[] = [
  { id: 'library', label: 'Your Library', icon: Library },
  { id: 'playlists', label: 'Playlists', icon: ListMusic },
  { id: 'liked', label: 'Liked Songs', icon: Heart },
  { id: 'recent', label: 'Recently Played', icon: Clock },
  { id: 'albums', label: 'Albums', icon: Disc },
  { id: 'artists', label: 'Artists', icon: Mic2 },
  { id: 'podcasts', label: 'Podcasts', icon: Radio },
  { id: 'drive', label: 'Google Drive', icon: HardDrive },
];

const ACCOUNT_NAV: NavItem[] = [
  { id: 'stats', label: 'Listening Stats', icon: BarChart3 },
  { id: 'settings', label: 'Profile & Settings', icon: Settings },
];

export const Sidebar: React.FC = () => {
  const {
    activeSection,
    setActiveSection,
    playlists,
    setSelectedPlaylistId,
    setSelectedAlbumId,
    setSelectedArtistId,
    createPlaylist,
    likedTrackIds,
    driveTracks,
  } = useSonicWave();

  const [createOpen, setCreateOpen] = useState(false);
  const [playlistName, setPlaylistName] = useState('');
  const [playlistDesc, setPlaylistDesc] = useState('');

  const navigate = (section: NavSection) => {
    setSelectedPlaylistId(null);
    setSelectedAlbumId(null);
    setSelectedArtistId(null);
    setActiveSection(section);
  };

  const handleCreatePlaylist = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!playlistName.trim()) return;
    const created = await createPlaylist(playlistName, playlistDesc);
    setPlaylistName('');
    setPlaylistDesc('');
    setCreateOpen(false);
    setSelectedPlaylistId(created.id);
    setActiveSection('playlists');
  };

  return (
    <>
      <aside className="hidden lg:flex flex-col w-64 shrink-0 bg-[#0c0c10] border-r border-white/[0.06] h-full select-none">
        {/* Brand */}
        <div className="px-5 pt-5 pb-4 flex items-center gap-3">
          <button
            type="button"
            onClick={() => navigate('home')}
            className="flex items-center gap-3 text-left group focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500 rounded-lg"
          >
            <img
              src="/icon.svg"
              alt="SonicWave logo"
              className="w-8 h-8 rounded-lg shrink-0"
            />
            <span className="font-display text-lg font-bold tracking-tight text-white whitespace-nowrap">
              SonicWave
            </span>
          </button>
        </div>

        {/* Scrollable Nav */}
        <div className="flex-1 overflow-y-auto px-3 pb-4 space-y-6">
          {/* Primary */}
          <nav aria-label="Discover" className="space-y-1">
            {PRIMARY_NAV.map((item) => {
              const Icon = item.icon;
              const active = activeSection === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => navigate(item.id)}
                  className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-medium transition-colors whitespace-nowrap ${
                    active
                      ? 'bg-emerald-500/15 text-emerald-400'
                      : 'text-zinc-400 hover:text-zinc-100 hover:bg-white/[0.04]'
                  }`}
                >
                  <Icon className="w-4 h-4 shrink-0" />
                  <span>{item.label}</span>
                </button>
              );
            })}
          </nav>

          {/* Library */}
          <div>
            <div className="px-3 mb-2 flex items-center justify-between">
              <span className="text-xs font-semibold text-zinc-500 tracking-wide">
                Your Collection
              </span>
              <button
                type="button"
                onClick={() => setCreateOpen(true)}
                title="Create new playlist"
                aria-label="Create new playlist"
                className="p-1 rounded-lg text-zinc-400 hover:text-emerald-400 hover:bg-white/[0.06] transition-colors"
              >
                <Plus className="w-4 h-4" />
              </button>
            </div>
            <nav aria-label="Library" className="space-y-0.5">
              {LIBRARY_NAV.map((item) => {
                const Icon = item.icon;
                const active = activeSection === item.id;
                const countLabel =
                  item.id === 'liked' && likedTrackIds.length > 0
                    ? String(likedTrackIds.length)
                    : item.id === 'drive' && driveTracks.length > 0
                      ? String(driveTracks.length)
                      : null;

                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => navigate(item.id)}
                    className={`w-full flex items-center justify-between gap-2 px-3 py-2 rounded-xl text-sm font-medium transition-colors whitespace-nowrap ${
                      active
                        ? 'bg-white/[0.08] text-white'
                        : 'text-zinc-400 hover:text-zinc-100 hover:bg-white/[0.04]'
                    }`}
                  >
                    <span className="flex items-center gap-3 min-w-0">
                      <Icon
                        className={`w-4 h-4 shrink-0 ${
                          active
                            ? 'text-emerald-400'
                            : item.id === 'liked'
                              ? 'text-violet-400'
                              : ''
                        }`}
                      />
                      <span className="truncate">{item.label}</span>
                    </span>
                    {countLabel && (
                      <span className="font-mono-nums text-xs text-zinc-500">
                        {countLabel}
                      </span>
                    )}
                  </button>
                );
              })}
            </nav>
          </div>

          {/* User Playlists shortcut list */}
          {playlists.length > 0 && (
            <div>
              <div className="px-3 mb-2 text-xs font-semibold text-zinc-500 tracking-wide">
                Playlists
              </div>
              <div className="space-y-0.5">
                {playlists.slice(0, 8).map((pl) => (
                  <button
                    key={pl.id}
                    type="button"
                    onClick={() => {
                      setSelectedPlaylistId(pl.id);
                      setActiveSection('playlists');
                    }}
                    className="w-full flex items-center justify-between gap-2 px-3 py-1.5 rounded-lg text-xs text-zinc-400 hover:text-zinc-100 hover:bg-white/[0.04] text-left"
                  >
                    <span className="truncate">{pl.name}</span>
                    <span className="font-mono-nums text-zinc-600 shrink-0">
                      {pl.trackIds.length}
                    </span>
                  </button>
                ))}
              </div>
            </div>
          )}

          {/* Analytics & Settings */}
          <div>
            <div className="px-3 mb-2 text-xs font-semibold text-zinc-500 tracking-wide">
              Insights & Account
            </div>
            <nav aria-label="Account" className="space-y-0.5">
              {ACCOUNT_NAV.map((item) => {
                const Icon = item.icon;
                const active = activeSection === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => navigate(item.id)}
                    className={`w-full flex items-center gap-3 px-3 py-2 rounded-xl text-sm font-medium transition-colors whitespace-nowrap ${
                      active
                        ? 'bg-violet-500/15 text-violet-300'
                        : 'text-zinc-400 hover:text-zinc-100 hover:bg-white/[0.04]'
                    }`}
                  >
                    <Icon className="w-4 h-4 shrink-0" />
                    <span>{item.label}</span>
                  </button>
                );
              })}
            </nav>
          </div>
        </div>

        {/* Footer install CTA */}
        <div className="p-3 border-t border-white/[0.06]">
          <PWAInstallButton />
        </div>
      </aside>

      {/* Create Playlist Modal */}
      {createOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 backdrop-blur-sm p-4">
          <div className="w-full max-w-md rounded-2xl bg-zinc-900 border border-white/10 p-6 shadow-2xl">
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-lg font-semibold text-white">Create Playlist</h2>
              <button
                type="button"
                onClick={() => setCreateOpen(false)}
                className="p-1.5 rounded-lg text-zinc-400 hover:text-white hover:bg-white/10"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <form onSubmit={(e) => void handleCreatePlaylist(e)} className="space-y-4">
              <div>
                <label className="block text-xs font-medium text-zinc-400 mb-1.5">
                  Playlist name
                </label>
                <input
                  type="text"
                  required
                  maxLength={120}
                  value={playlistName}
                  onChange={(e) => setPlaylistName(e.target.value)}
                  placeholder="Late Night Coding Mix"
                  className="w-full rounded-xl bg-zinc-950 border border-white/10 px-3.5 py-2.5 text-sm text-white placeholder-zinc-500 focus:outline-none focus:border-emerald-500"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-zinc-400 mb-1.5">
                  Description (optional)
                </label>
                <textarea
                  rows={3}
                  maxLength={500}
                  value={playlistDesc}
                  onChange={(e) => setPlaylistDesc(e.target.value)}
                  placeholder="Atmospheric tracks for deep focus..."
                  className="w-full rounded-xl bg-zinc-950 border border-white/10 px-3.5 py-2.5 text-sm text-white placeholder-zinc-500 focus:outline-none focus:border-emerald-500 resize-none"
                />
              </div>
              <div className="flex items-center justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setCreateOpen(false)}
                  className="px-4 py-2 rounded-xl text-sm font-medium text-zinc-300 hover:bg-white/10"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 rounded-xl bg-emerald-500 text-zinc-950 text-sm font-semibold hover:bg-emerald-400"
                >
                  Create
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </>
  );
};
