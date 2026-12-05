/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */
import React from 'react';
import { SonicWaveProvider, useSonicWave } from './context/SonicWaveContext';
import { ErrorBoundary } from './components/ErrorBoundary';
import { OfflineIndicator } from './components/PWAInstallButton';
import { PlayerBar } from './components/PlayerBar';
import { QueuePanel } from './components/QueuePanel';
import { Sidebar } from './components/Sidebar';
import { TopBar } from './components/TopBar';
import { DriveView } from './components/views/DriveView';
import { ExploreView } from './components/views/ExploreView';
import { HomeView } from './components/views/HomeView';
import {
  AlbumsView,
  ArtistsView,
  LibraryOverviewView,
  LikedSongsView,
  PlaylistsView,
  PodcastsView,
  RecentlyPlayedView,
} from './components/views/LibraryViews';
import { SearchView } from './components/views/SearchView';
import { SettingsView } from './components/views/SettingsView';
import { StatsView } from './components/views/StatsView';

const MainViewport: React.FC = () => {
  const { activeSection, toastMessage } = useSonicWave();

  const renderSection = () => {
    switch (activeSection) {
      case 'home':
        return <HomeView />;
      case 'search':
        return <SearchView />;
      case 'explore':
        return <ExploreView />;
      case 'library':
        return <LibraryOverviewView />;
      case 'playlists':
        return <PlaylistsView />;
      case 'liked':
        return <LikedSongsView />;
      case 'recent':
        return <RecentlyPlayedView />;
      case 'albums':
        return <AlbumsView />;
      case 'artists':
        return <ArtistsView />;
      case 'podcasts':
        return <PodcastsView />;
      case 'drive':
        return <DriveView />;
      case 'stats':
        return <StatsView />;
      case 'settings':
        return <SettingsView />;
      default:
        return <HomeView />;
    }
  };

  return (
    <div className="h-screen w-screen overflow-hidden flex flex-col bg-[#09090b] text-zinc-100">
      <OfflineIndicator />

      {/* Main 3-column desktop body */}
      <div className="flex-1 min-h-0 flex overflow-hidden">
        <Sidebar />

        <div className="flex-1 min-w-0 flex flex-col overflow-hidden bg-gradient-to-b from-[#111118] via-[#09090b] to-[#09090b]">
          <TopBar />
          <main className="flex-1 overflow-y-auto px-4 sm:px-6 lg:px-8 pt-6 pb-32 lg:pb-8">
            <div className="max-w-7xl mx-auto">{renderSection()}</div>
          </main>
        </div>

        <QueuePanel />
      </div>

      <PlayerBar />

      {toastMessage && (
        <div
          role="status"
          className="fixed bottom-28 lg:bottom-26 right-6 z-40 px-4 py-2.5 rounded-xl bg-zinc-900 border border-emerald-500/30 text-xs font-medium text-zinc-100 shadow-2xl"
        >
          {toastMessage}
        </div>
      )}
    </div>
  );
};

export default function App() {
  return (
    <ErrorBoundary>
      <SonicWaveProvider>
        <MainViewport />
      </SonicWaveProvider>
    </ErrorBoundary>
  );
}
