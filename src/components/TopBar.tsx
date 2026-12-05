import React from 'react';
import { ListMusic, LogOut, Search, User } from 'lucide-react';
import { useSonicWave } from '../context/SonicWaveContext';
import { NavSection } from '../types/music';
import { GoogleLogoSvg } from './ArtworkImage';
import { PWAInstallButton } from './PWAInstallButton';

const SECTION_TITLES: Record<NavSection, string> = {
  home: 'Home',
  search: 'Search',
  explore: 'Explore',
  library: 'Your Library',
  playlists: 'Playlists',
  liked: 'Liked Songs',
  recent: 'Recently Played',
  albums: 'Albums',
  artists: 'Artists',
  podcasts: 'Podcasts',
  drive: 'Google Drive',
  stats: 'Listening Stats',
  settings: 'Profile & Settings',
};

export const TopBar: React.FC = () => {
  const {
    activeSection,
    setActiveSection,
    searchQuery,
    setSearchQuery,
    queuePanelOpen,
    setQueuePanelOpen,
    user,
    profile,
    signInGoogle,
    signOutUser,
    syncing,
  } = useSonicWave();

  return (
    <header className="sticky top-0 z-20 flex items-center justify-between gap-4 px-4 lg:px-8 py-3 bg-[#09090b]/85 backdrop-blur-xl border-b border-white/[0.06]">
      {/* Zone 1: Brand (mobile) + Section title (desktop) */}
      <div className="flex items-center gap-3 min-w-0 shrink-0">
        <button
          type="button"
          onClick={() => setActiveSection('home')}
          className="lg:hidden flex items-center gap-2 shrink-0"
        >
          <img src="/icon.svg" alt="SonicWave" className="w-7 h-7 rounded-lg" />
          <span className="font-display text-base font-bold text-white whitespace-nowrap">
            SonicWave
          </span>
        </button>
        <h1 className="hidden lg:block font-display text-base font-semibold text-zinc-100 whitespace-nowrap">
          {SECTION_TITLES[activeSection]}
        </h1>
      </div>

      {/* Zone 2: Quick Search trigger */}
      <div className="flex-1 max-w-md hidden sm:block">
        <div className="relative">
          <Search className="w-4 h-4 text-zinc-500 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="search"
            value={searchQuery}
            onFocus={() => {
              if (activeSection !== 'search') setActiveSection('search');
            }}
            onChange={(e) => {
              setSearchQuery(e.target.value);
              if (activeSection !== 'search') setActiveSection('search');
            }}
            placeholder="Search songs, podcasts, artists, or Drive..."
            aria-label="Search music and podcasts"
            className="w-full rounded-xl bg-white/[0.05] border border-white/[0.08] pl-10 pr-4 py-2 text-sm text-zinc-100 placeholder-zinc-500 focus:outline-none focus:border-emerald-500/60 focus:bg-white/[0.08] transition-colors"
          />
        </div>
      </div>

      {/* Zone 3: Queue toggle, PWA install, Auth */}
      <div className="flex items-center gap-2.5 shrink-0">
        <div className="lg:hidden">
          <PWAInstallButton compact />
        </div>

        <button
          type="button"
          onClick={() => setQueuePanelOpen((v) => !v)}
          aria-label="Toggle Play Queue"
          title="Toggle Play Queue"
          className={`hidden xl:inline-flex items-center gap-2 px-3 py-2 rounded-xl text-xs font-medium border transition-colors whitespace-nowrap shrink-0 ${
            queuePanelOpen
              ? 'bg-emerald-500/15 border-emerald-500/30 text-emerald-300'
              : 'bg-white/[0.04] border-white/[0.08] text-zinc-300 hover:bg-white/[0.08]'
          }`}
        >
          <ListMusic className="w-4 h-4" />
          <span>Queue</span>
        </button>

        {user ? (
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setActiveSection('settings')}
              className="flex items-center gap-2 px-2.5 py-1.5 rounded-xl bg-white/[0.05] border border-white/[0.08] hover:bg-white/[0.09] transition-colors whitespace-nowrap shrink-0"
            >
              {profile.photoUrl ? (
                <img
                  src={profile.photoUrl}
                  alt={profile.displayName}
                  referrerPolicy="no-referrer"
                  className="w-6 h-6 rounded-lg object-cover"
                />
              ) : (
                <User className="w-4 h-4 text-emerald-400" />
              )}
              <span className="text-xs font-medium text-zinc-200 max-w-[110px] truncate hidden md:inline">
                {syncing ? 'Syncing...' : profile.displayName}
              </span>
            </button>
            <button
              type="button"
              onClick={() => void signOutUser()}
              title="Sign out to Guest Mode"
              aria-label="Sign out"
              className="p-2 rounded-xl text-zinc-400 hover:text-white hover:bg-white/[0.06] transition-colors"
            >
              <LogOut className="w-4 h-4" />
            </button>
          </div>
        ) : (
          <button
            type="button"
            onClick={() => void signInGoogle()}
            className="gsi-material-button"
          >
            <div className="gsi-material-button-content-wrapper">
              <div className="gsi-material-button-icon">
                <GoogleLogoSvg className="w-4 h-4" />
              </div>
              <span className="gsi-material-button-contents">Sign in with Google</span>
            </div>
          </button>
        )}
      </div>
    </header>
  );
};
