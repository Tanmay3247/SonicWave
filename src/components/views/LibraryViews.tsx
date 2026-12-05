import React, { useState } from 'react';
import {
  ArrowLeft,
  Check,
  Clock,
  Disc,
  Download,
  Heart,
  ListMusic,
  Mic2,
  Play,
  Plus,
  Radio,
  Search,
  Trash2,
  UserCheck,
  UserPlus,
} from 'lucide-react';
import {
  CATALOG_ALBUMS,
  CATALOG_ARTISTS,
  CATALOG_TRACKS,
  CURATED_PLAYLISTS,
} from '../../data/catalog';
import { useSonicWave } from '../../context/SonicWaveContext';
import { searchItunesPodcasts } from '../../lib/itunesApi';
import { Track } from '../../types/music';
import { ArtworkImage, formatBytes } from '../ArtworkImage';
import { TrackRow } from '../TrackRow';

export const LibraryOverviewView: React.FC = () => {
  const {
    playlists,
    likedTrackIds,
    savedAlbumIds,
    followedArtistIds,
    offlineEntries,
    trackMap,
    setActiveSection,
    setSelectedPlaylistId,
    removeTrackOffline,
    playTrack,
  } = useSonicWave();

  const offlineList = Object.values(offlineEntries);

  return (
    <div className="space-y-8 pb-8">
      <div>
        <h2 className="font-display text-2xl sm:text-3xl font-bold text-white">Your Library</h2>
        <p className="text-sm text-zinc-400 mt-1">
          Playlists, liked tracks, saved albums, followed artists, and offline cached audio.
        </p>
      </div>

      {/* Quick Summary Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <button
          type="button"
          onClick={() => setActiveSection('liked')}
          className="p-5 rounded-2xl bg-gradient-to-br from-emerald-950/80 via-zinc-900 to-zinc-950 border border-emerald-500/20 text-left hover:border-emerald-500/40 transition-colors"
        >
          <Heart className="w-5 h-5 text-emerald-400 fill-emerald-400 mb-3" />
          <div className="text-base font-bold text-white">Liked Songs</div>
          <div className="font-mono-nums text-xs text-zinc-400 mt-1">
            {likedTrackIds.length} tracks
          </div>
        </button>

        <button
          type="button"
          onClick={() => setActiveSection('playlists')}
          className="p-5 rounded-2xl bg-white/[0.03] border border-white/[0.08] text-left hover:bg-white/[0.06] transition-colors"
        >
          <ListMusic className="w-5 h-5 text-violet-400 mb-3" />
          <div className="text-base font-bold text-white">Playlists</div>
          <div className="font-mono-nums text-xs text-zinc-400 mt-1">
            {playlists.length} custom · {CURATED_PLAYLISTS.length} curated
          </div>
        </button>

        <button
          type="button"
          onClick={() => setActiveSection('albums')}
          className="p-5 rounded-2xl bg-white/[0.03] border border-white/[0.08] text-left hover:bg-white/[0.06] transition-colors"
        >
          <Disc className="w-5 h-5 text-emerald-400 mb-3" />
          <div className="text-base font-bold text-white">Saved Albums</div>
          <div className="font-mono-nums text-xs text-zinc-400 mt-1">
            {savedAlbumIds.length} saved
          </div>
        </button>

        <button
          type="button"
          onClick={() => setActiveSection('artists')}
          className="p-5 rounded-2xl bg-white/[0.03] border border-white/[0.08] text-left hover:bg-white/[0.06] transition-colors"
        >
          <Mic2 className="w-5 h-5 text-violet-400 mb-3" />
          <div className="text-base font-bold text-white">Followed Artists</div>
          <div className="font-mono-nums text-xs text-zinc-400 mt-1">
            {followedArtistIds.length} artists
          </div>
        </button>
      </div>

      {/* Playlists quick grid */}
      <section>
        <div className="flex items-center justify-between mb-3">
          <h3 className="font-display text-lg font-bold text-white">Your Playlists</h3>
          <button
            type="button"
            onClick={() => setActiveSection('playlists')}
            className="text-xs font-medium text-emerald-400 hover:text-emerald-300"
          >
            Manage playlists
          </button>
        </div>
        {playlists.length === 0 ? (
          <div className="p-6 rounded-2xl bg-white/[0.02] border border-white/[0.06] text-sm text-zinc-400">
            No custom playlists yet. Open Playlists to create your first mix.
          </div>
        ) : (
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
            {playlists.map((pl) => (
              <button
                key={pl.id}
                type="button"
                onClick={() => {
                  setSelectedPlaylistId(pl.id);
                  setActiveSection('playlists');
                }}
                className="p-3.5 rounded-2xl bg-white/[0.03] hover:bg-white/[0.07] border border-white/[0.06] text-left transition-colors"
              >
                <ArtworkImage
                  src={pl.coverKey}
                  alt={pl.name}
                  className="w-full aspect-square mb-3"
                  rounded="rounded-xl"
                />
                <div className="text-sm font-semibold text-white truncate">{pl.name}</div>
                <div className="font-mono-nums text-xs text-zinc-400 mt-0.5">
                  {pl.trackIds.length} tracks
                </div>
              </button>
            ))}
          </div>
        )}
      </section>

      {/* Offline Downloads */}
      <section>
        <div className="flex items-center gap-2 mb-3">
          <Download className="w-4 h-4 text-emerald-400" />
          <h3 className="font-display text-lg font-bold text-white">
            Offline Browser Cache ({offlineList.length})
          </h3>
        </div>
        {offlineList.length === 0 ? (
          <div className="p-6 rounded-2xl bg-white/[0.02] border border-white/[0.06] text-sm text-zinc-400">
            Click the download icon on any track in Search, Catalog, or Drive to cache it for offline playback.
          </div>
        ) : (
          <div className="rounded-2xl bg-white/[0.02] border border-white/[0.06] divide-y divide-white/[0.06]">
            {offlineList.map((entry) => {
              const track = trackMap[entry.trackId];
              return (
                <div
                  key={entry.trackId}
                  className="flex items-center justify-between gap-3 px-4 py-3"
                >
                  <button
                    type="button"
                    onClick={() => track && void playTrack(track)}
                    className="flex items-center gap-3 min-w-0 text-left flex-1"
                  >
                    <Play className="w-4 h-4 text-emerald-400 shrink-0" />
                    <div className="min-w-0">
                      <div className="text-sm font-medium text-white truncate">
                        {entry.title}
                      </div>
                      <div className="text-xs text-zinc-400 truncate">
                        {entry.artistName} · {formatBytes(entry.sizeBytes)}
                      </div>
                    </div>
                  </button>
                  <button
                    type="button"
                    onClick={() => void removeTrackOffline(entry.trackId)}
                    className="p-2 rounded-lg text-zinc-400 hover:text-rose-400 hover:bg-rose-500/10"
                    title="Remove offline copy"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              );
            })}
          </div>
        )}
      </section>
    </div>
  );
};

export const PlaylistsView: React.FC = () => {
  const {
    playlists,
    selectedPlaylistId,
    setSelectedPlaylistId,
    createPlaylist,
    deletePlaylist,
    removeTrackFromPlaylist,
    trackMap,
    playQueue,
  } = useSonicWave();

  const [newName, setNewName] = useState('');
  const [newDesc, setNewDesc] = useState('');
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);

  const allPlaylists = [...playlists, ...CURATED_PLAYLISTS];
  const activePlaylist = allPlaylists.find((p) => p.id === selectedPlaylistId) || null;

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newName.trim()) return;
    const created = await createPlaylist(newName, newDesc);
    setNewName('');
    setNewDesc('');
    setSelectedPlaylistId(created.id);
  };

  if (activePlaylist) {
    const resolvedTracks = activePlaylist.trackIds
      .map((id) => trackMap[id])
      .filter((t): t is Track => Boolean(t));

    return (
      <div className="space-y-6 pb-8">
        <button
          type="button"
          onClick={() => setSelectedPlaylistId(null)}
          className="inline-flex items-center gap-1.5 text-xs font-medium text-zinc-400 hover:text-white"
        >
          <ArrowLeft className="w-4 h-4" />
          Back to Playlists
        </button>

        <div className="flex flex-col sm:flex-row sm:items-end gap-6 p-6 rounded-2xl bg-gradient-to-br from-emerald-950/40 via-zinc-900 to-zinc-950 border border-white/[0.08]">
          <ArtworkImage
            src={activePlaylist.coverKey}
            alt={activePlaylist.name}
            className="w-40 h-40 shadow-2xl"
            rounded="rounded-2xl"
          />
          <div className="min-w-0 flex-1 space-y-2">
            <div className="text-xs font-medium text-emerald-400">
              {activePlaylist.isCurated ? 'Curated Mix' : 'Personal Playlist'}
            </div>
            <h2 className="font-display text-2xl sm:text-4xl font-bold text-white">
              {activePlaylist.name}
            </h2>
            {activePlaylist.description && (
              <p className="text-sm text-zinc-300 max-w-xl">{activePlaylist.description}</p>
            )}
            <div className="font-mono-nums text-xs text-zinc-400 pt-1">
              {resolvedTracks.length} tracks
            </div>
            <div className="flex flex-wrap items-center gap-3 pt-2">
              {resolvedTracks.length > 0 && (
                <button
                  type="button"
                  onClick={() => void playQueue(resolvedTracks, 0)}
                  className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-emerald-500 text-zinc-950 text-xs font-semibold hover:bg-emerald-400"
                >
                  <Play className="w-4 h-4 fill-zinc-950" />
                  Play All
                </button>
              )}
              {!activePlaylist.isCurated && (
                <button
                  type="button"
                  onClick={() => setConfirmDeleteId(activePlaylist.id)}
                  className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-white/[0.06] hover:bg-rose-500/20 text-zinc-300 hover:text-rose-300 text-xs font-medium transition-colors"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                  Delete Playlist
                </button>
              )}
            </div>
          </div>
        </div>

        {resolvedTracks.length === 0 ? (
          <div className="py-12 text-center rounded-2xl border border-white/[0.06] bg-white/[0.02] text-sm text-zinc-400">
            This playlist has no tracks yet. Use the menu on any song to add it here.
          </div>
        ) : (
          <div className="rounded-2xl bg-white/[0.02] border border-white/[0.06] p-2">
            {resolvedTracks.map((track, idx) => (
              <TrackRow
                key={`${track.id}_${idx}`}
                track={track}
                index={idx}
                contextQueue={resolvedTracks}
                onRemoveFromPlaylist={
                  activePlaylist.isCurated
                    ? undefined
                    : () => void removeTrackFromPlaylist(activePlaylist.id, track.id)
                }
              />
            ))}
          </div>
        )}

        {confirmDeleteId && (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4">
            <div className="w-full max-w-sm rounded-2xl bg-zinc-900 border border-white/10 p-6 space-y-4">
              <h3 className="text-lg font-semibold text-white">Delete playlist?</h3>
              <p className="text-sm text-zinc-400">
                Remove &ldquo;{activePlaylist.name}&rdquo; from your library? This cannot be undone.
              </p>
              <div className="flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setConfirmDeleteId(null)}
                  className="px-4 py-2 rounded-xl text-xs font-medium text-zinc-300 hover:bg-white/10"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  onClick={() => {
                    void deletePlaylist(confirmDeleteId);
                    setConfirmDeleteId(null);
                  }}
                  className="px-4 py-2 rounded-xl bg-rose-500 text-white text-xs font-semibold hover:bg-rose-400"
                >
                  Delete
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    );
  }

  return (
    <div className="space-y-8 pb-8">
      <div>
        <h2 className="font-display text-2xl sm:text-3xl font-bold text-white">Playlists</h2>
        <p className="text-sm text-zinc-400 mt-1">
          Create custom playlists synced to your account or play curated SonicWave mixes.
        </p>
      </div>

      {/* Inline Create Playlist Form */}
      <form
        onSubmit={(e) => void handleCreate(e)}
        className="p-4 rounded-2xl bg-white/[0.03] border border-white/[0.07] flex flex-col sm:flex-row gap-3"
      >
        <input
          type="text"
          required
          maxLength={120}
          value={newName}
          onChange={(e) => setNewName(e.target.value)}
          placeholder="New playlist name..."
          className="flex-1 rounded-xl bg-zinc-950 border border-white/10 px-3.5 py-2 text-sm text-white placeholder-zinc-500 focus:outline-none focus:border-emerald-500"
        />
        <input
          type="text"
          maxLength={500}
          value={newDesc}
          onChange={(e) => setNewDesc(e.target.value)}
          placeholder="Optional description..."
          className="flex-1 rounded-xl bg-zinc-950 border border-white/10 px-3.5 py-2 text-sm text-white placeholder-zinc-500 focus:outline-none focus:border-emerald-500"
        />
        <button
          type="submit"
          className="inline-flex items-center justify-center gap-2 px-4 py-2 rounded-xl bg-emerald-500 text-zinc-950 text-xs font-semibold hover:bg-emerald-400 whitespace-nowrap"
        >
          <Plus className="w-4 h-4" />
          Create Playlist
        </button>
      </form>

      {playlists.length > 0 && (
        <section>
          <h3 className="font-display text-lg font-bold text-white mb-3">Your Playlists</h3>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
            {playlists.map((pl) => (
              <button
                key={pl.id}
                type="button"
                onClick={() => setSelectedPlaylistId(pl.id)}
                className="p-3.5 rounded-2xl bg-white/[0.03] hover:bg-white/[0.07] border border-white/[0.06] text-left transition-colors"
              >
                <ArtworkImage
                  src={pl.coverKey}
                  alt={pl.name}
                  className="w-full aspect-square mb-3"
                  rounded="rounded-xl"
                />
                <div className="text-sm font-semibold text-white truncate">{pl.name}</div>
                <div className="font-mono-nums text-xs text-zinc-400 mt-0.5">
                  {pl.trackIds.length} tracks
                </div>
              </button>
            ))}
          </div>
        </section>
      )}

      <section>
        <h3 className="font-display text-lg font-bold text-white mb-3">Curated Mixes</h3>
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
          {CURATED_PLAYLISTS.map((pl) => (
            <button
              key={pl.id}
              type="button"
              onClick={() => setSelectedPlaylistId(pl.id)}
              className="p-3.5 rounded-2xl bg-white/[0.03] hover:bg-white/[0.07] border border-white/[0.06] text-left transition-colors"
            >
              <ArtworkImage
                src={pl.coverKey}
                alt={pl.name}
                className="w-full aspect-square mb-3"
                rounded="rounded-xl"
              />
              <div className="text-sm font-semibold text-white truncate">{pl.name}</div>
              <div className="text-xs text-zinc-400 mt-0.5 truncate">{pl.subtitle}</div>
            </button>
          ))}
        </div>
      </section>
    </div>
  );
};

export const LikedSongsView: React.FC = () => {
  const { likedTrackIds, trackMap, playQueue } = useSonicWave();
  const likedTracks = likedTrackIds
    .map((id) => trackMap[id])
    .filter((t): t is Track => Boolean(t));

  return (
    <div className="space-y-6 pb-8">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 p-6 rounded-2xl bg-gradient-to-br from-violet-950/60 via-zinc-900 to-zinc-950 border border-white/[0.08]">
        <div>
          <div className="text-xs font-medium text-violet-300">Collection</div>
          <h2 className="font-display text-3xl font-bold text-white mt-1">Liked Songs</h2>
          <p className="font-mono-nums text-xs text-zinc-400 mt-1">
            {likedTracks.length} saved tracks
          </p>
        </div>
        {likedTracks.length > 0 && (
          <button
            type="button"
            onClick={() => void playQueue(likedTracks, 0)}
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-emerald-500 text-zinc-950 text-xs font-semibold hover:bg-emerald-400 w-fit"
          >
            <Play className="w-4 h-4 fill-zinc-950" />
            Play Liked Songs
          </button>
        )}
      </div>

      {likedTracks.length === 0 ? (
        <div className="py-16 text-center rounded-2xl border border-white/[0.06] bg-white/[0.02]">
          <Heart className="w-8 h-8 text-zinc-500 mx-auto mb-3" />
          <p className="text-sm text-zinc-300">No liked songs yet.</p>
          <p className="text-xs text-zinc-500 mt-1">
            Tap the heart icon or press Ctrl+L while listening to save tracks here.
          </p>
        </div>
      ) : (
        <div className="rounded-2xl bg-white/[0.02] border border-white/[0.06] p-2">
          {likedTracks.map((track, idx) => (
            <TrackRow
              key={track.id}
              track={track}
              index={idx}
              contextQueue={likedTracks}
            />
          ))}
        </div>
      )}
    </div>
  );
};

export const RecentlyPlayedView: React.FC = () => {
  const { recentlyPlayed, trackMap, playQueue } = useSonicWave();
  const tracks = recentlyPlayed
    .map((e) => trackMap[e.trackId])
    .filter((t): t is Track => Boolean(t));

  return (
    <div className="space-y-6 pb-8">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="font-display text-2xl sm:text-3xl font-bold text-white">
            Recently Played
          </h2>
          <p className="text-sm text-zinc-400 mt-1">
            Your latest listening history across sessions.
          </p>
        </div>
        {tracks.length > 0 && (
          <button
            type="button"
            onClick={() => void playQueue(tracks, 0)}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-emerald-500 text-zinc-950 text-xs font-semibold hover:bg-emerald-400"
          >
            <Play className="w-4 h-4 fill-zinc-950" />
            Replay Recent
          </button>
        )}
      </div>

      {tracks.length === 0 ? (
        <div className="py-16 text-center rounded-2xl border border-white/[0.06] bg-white/[0.02]">
          <Clock className="w-8 h-8 text-zinc-500 mx-auto mb-3" />
          <p className="text-sm text-zinc-300">No playback history yet.</p>
          <p className="text-xs text-zinc-500 mt-1">Start playing any track to build your history.</p>
        </div>
      ) : (
        <div className="rounded-2xl bg-white/[0.02] border border-white/[0.06] p-2">
          {tracks.map((track, idx) => (
            <TrackRow
              key={`${track.id}_${idx}`}
              track={track}
              index={idx}
              contextQueue={tracks}
            />
          ))}
        </div>
      )}
    </div>
  );
};

export const AlbumsView: React.FC = () => {
  const {
    selectedAlbumId,
    setSelectedAlbumId,
    savedAlbumIds,
    toggleSaveAlbum,
    trackMap,
    playQueue,
  } = useSonicWave();

  const activeAlbum = CATALOG_ALBUMS.find((a) => a.id === selectedAlbumId) || null;

  if (activeAlbum) {
    const albumTracks = activeAlbum.trackIds
      .map((id) => trackMap[id])
      .filter((t): t is Track => Boolean(t));
    const isSaved = savedAlbumIds.includes(activeAlbum.id);

    return (
      <div className="space-y-6 pb-8">
        <button
          type="button"
          onClick={() => setSelectedAlbumId(null)}
          className="inline-flex items-center gap-1.5 text-xs font-medium text-zinc-400 hover:text-white"
        >
          <ArrowLeft className="w-4 h-4" />
          Back to Albums
        </button>

        <div className="flex flex-col sm:flex-row sm:items-end gap-6 p-6 rounded-2xl bg-white/[0.03] border border-white/[0.08]">
          <ArtworkImage
            src={activeAlbum.coverUrl}
            alt={activeAlbum.title}
            className="w-40 h-40 shadow-2xl"
            rounded="rounded-2xl"
          />
          <div className="space-y-2 flex-1">
            <div className="text-xs font-medium text-emerald-400">Album · {activeAlbum.genre}</div>
            <h2 className="font-display text-3xl font-bold text-white">{activeAlbum.title}</h2>
            <p className="text-sm text-zinc-300">
              {activeAlbum.artistName} · {activeAlbum.releaseYear}
            </p>
            <div className="flex items-center gap-3 pt-2">
              <button
                type="button"
                onClick={() => void playQueue(albumTracks, 0)}
                className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-emerald-500 text-zinc-950 text-xs font-semibold hover:bg-emerald-400"
              >
                <Play className="w-4 h-4 fill-zinc-950" />
                Play Album
              </button>
              <button
                type="button"
                onClick={() => void toggleSaveAlbum(activeAlbum)}
                className={`inline-flex items-center gap-2 px-4 py-2.5 rounded-xl border text-xs font-semibold transition-colors ${
                  isSaved
                    ? 'bg-emerald-500/15 border-emerald-500/30 text-emerald-300'
                    : 'bg-white/[0.05] border-white/10 text-zinc-200 hover:bg-white/[0.09]'
                }`}
              >
                {isSaved ? <Check className="w-4 h-4" /> : <Plus className="w-4 h-4" />}
                {isSaved ? 'Saved in Library' : 'Save Album'}
              </button>
            </div>
          </div>
        </div>

        <div className="rounded-2xl bg-white/[0.02] border border-white/[0.06] p-2">
          {albumTracks.map((t, idx) => (
            <TrackRow
              key={t.id}
              track={t}
              index={idx}
              contextQueue={albumTracks}
              showAlbum={false}
            />
          ))}
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6 pb-8">
      <div>
        <h2 className="font-display text-2xl sm:text-3xl font-bold text-white">Albums</h2>
        <p className="text-sm text-zinc-400 mt-1">
          Saved releases and featured full-length records.
        </p>
      </div>

      <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
        {CATALOG_ALBUMS.map((album) => {
          const isSaved = savedAlbumIds.includes(album.id);
          return (
            <div
              key={album.id}
              onClick={() => setSelectedAlbumId(album.id)}
              className="group p-3.5 rounded-2xl bg-white/[0.03] hover:bg-white/[0.07] border border-white/[0.06] cursor-pointer transition-colors"
            >
              <ArtworkImage
                src={album.coverUrl}
                alt={album.title}
                className="w-full aspect-square mb-3"
                rounded="rounded-xl"
              />
              <div className="flex items-center justify-between gap-2">
                <div className="text-sm font-semibold text-white truncate">{album.title}</div>
                {isSaved && <Check className="w-3.5 h-3.5 text-emerald-400 shrink-0" />}
              </div>
              <div className="text-xs text-zinc-400 truncate mt-0.5">
                {album.artistName} · {album.releaseYear}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};

export const ArtistsView: React.FC = () => {
  const {
    selectedArtistId,
    setSelectedArtistId,
    followedArtistIds,
    toggleFollowArtist,
    playQueue,
  } = useSonicWave();

  const activeArtist = CATALOG_ARTISTS.find((a) => a.id === selectedArtistId) || null;

  if (activeArtist) {
    const artistTracks = CATALOG_TRACKS.filter((t) => t.artistId === activeArtist.id);
    const isFollowed = followedArtistIds.includes(activeArtist.id);

    return (
      <div className="space-y-6 pb-8">
        <button
          type="button"
          onClick={() => setSelectedArtistId(null)}
          className="inline-flex items-center gap-1.5 text-xs font-medium text-zinc-400 hover:text-white"
        >
          <ArrowLeft className="w-4 h-4" />
          Back to Artists
        </button>

        <div className="flex flex-col sm:flex-row sm:items-center gap-6 p-6 rounded-2xl bg-white/[0.03] border border-white/[0.08]">
          <ArtworkImage
            src={activeArtist.imageUrl}
            alt={activeArtist.name}
            className="w-36 h-36 shadow-2xl"
            rounded="rounded-full"
          />
          <div className="space-y-2 flex-1">
            <div className="text-xs font-medium text-emerald-400">
              {activeArtist.genre} · {activeArtist.monthlyListeners}
            </div>
            <h2 className="font-display text-3xl font-bold text-white">{activeArtist.name}</h2>
            <p className="text-sm text-zinc-300 max-w-xl">{activeArtist.bio}</p>
            <div className="flex items-center gap-3 pt-2">
              {artistTracks.length > 0 && (
                <button
                  type="button"
                  onClick={() => void playQueue(artistTracks, 0)}
                  className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-emerald-500 text-zinc-950 text-xs font-semibold hover:bg-emerald-400"
                >
                  <Play className="w-4 h-4 fill-zinc-950" />
                  Play Top Tracks
                </button>
              )}
              <button
                type="button"
                onClick={() => void toggleFollowArtist(activeArtist)}
                className={`inline-flex items-center gap-2 px-4 py-2.5 rounded-xl border text-xs font-semibold transition-colors ${
                  isFollowed
                    ? 'bg-emerald-500/15 border-emerald-500/30 text-emerald-300'
                    : 'bg-white/[0.05] border-white/10 text-zinc-200 hover:bg-white/[0.09]'
                }`}
              >
                {isFollowed ? (
                  <UserCheck className="w-4 h-4" />
                ) : (
                  <UserPlus className="w-4 h-4" />
                )}
                {isFollowed ? 'Following' : 'Follow'}
              </button>
            </div>
          </div>
        </div>

        <div className="rounded-2xl bg-white/[0.02] border border-white/[0.06] p-2">
          {artistTracks.map((t, idx) => (
            <TrackRow key={t.id} track={t} index={idx} contextQueue={artistTracks} />
          ))}
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6 pb-8">
      <div>
        <h2 className="font-display text-2xl sm:text-3xl font-bold text-white">Artists</h2>
        <p className="text-sm text-zinc-400 mt-1">
          Follow artists to keep their discography close in your library.
        </p>
      </div>

      <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-5 gap-4">
        {CATALOG_ARTISTS.map((artist) => {
          const isFollowed = followedArtistIds.includes(artist.id);
          return (
            <div
              key={artist.id}
              onClick={() => setSelectedArtistId(artist.id)}
              className="p-4 rounded-2xl bg-white/[0.03] hover:bg-white/[0.07] border border-white/[0.06] cursor-pointer text-center transition-colors"
            >
              <ArtworkImage
                src={artist.imageUrl}
                alt={artist.name}
                className="w-28 h-28 mx-auto mb-3"
                rounded="rounded-full"
              />
              <div className="text-sm font-semibold text-white truncate">{artist.name}</div>
              <div className="text-xs text-zinc-400 mt-0.5 truncate">
                {isFollowed ? 'Following' : artist.genre}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};

export const PodcastsView: React.FC = () => {
  const { registerTracks, playQueue } = useSonicWave();
  const [podQuery, setPodQuery] = useState('');
  const [onlineEpisodes, setOnlineEpisodes] = useState<Track[]>([]);
  const [loading, setLoading] = useState(false);

  const builtInPodcasts = CATALOG_TRACKS.filter((t) => t.source === 'podcast');

  const handleSearch = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!podQuery.trim()) return;
    setLoading(true);
    try {
      const results = await searchItunesPodcasts(podQuery, 15);
      setOnlineEpisodes(results);
      registerTracks(results);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="space-y-8 pb-8">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h2 className="font-display text-2xl sm:text-3xl font-bold text-white">Podcasts</h2>
          <p className="text-sm text-zinc-400 mt-1">
            Studio craft shows and live online podcast episodes via iTunes Search.
          </p>
        </div>
        <button
          type="button"
          onClick={() => void playQueue(builtInPodcasts, 0)}
          className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-emerald-500 text-zinc-950 text-xs font-semibold hover:bg-emerald-400 w-fit"
        >
          <Play className="w-4 h-4 fill-zinc-950" />
          Play Featured Episodes
        </button>
      </div>

      <form onSubmit={(e) => void handleSearch(e)} className="flex gap-2 max-w-lg">
        <div className="relative flex-1">
          <Search className="w-4 h-4 text-zinc-500 absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={podQuery}
            onChange={(e) => setPodQuery(e.target.value)}
            placeholder="Search online podcasts (e.g., technology, design, music)..."
            className="w-full rounded-xl bg-white/[0.05] border border-white/[0.08] pl-10 pr-4 py-2.5 text-sm text-white placeholder-zinc-500 focus:outline-none focus:border-emerald-500"
          />
        </div>
        <button
          type="submit"
          disabled={loading}
          className="px-4 py-2.5 rounded-xl bg-violet-500 text-white text-xs font-semibold hover:bg-violet-400 whitespace-nowrap"
        >
          {loading ? 'Searching...' : 'Find Shows'}
        </button>
      </form>

      {onlineEpisodes.length > 0 && (
        <section>
          <div className="flex items-center gap-2 mb-3">
            <Radio className="w-4 h-4 text-violet-400" />
            <h3 className="font-display text-lg font-bold text-white">Online Podcast Results</h3>
          </div>
          <div className="rounded-2xl bg-white/[0.02] border border-white/[0.06] p-2">
            {onlineEpisodes.map((ep, idx) => (
              <TrackRow
                key={ep.id}
                track={ep}
                index={idx}
                contextQueue={onlineEpisodes}
              />
            ))}
          </div>
        </section>
      )}

      <section>
        <h3 className="font-display text-lg font-bold text-white mb-3">
          SonicWave Original Shows
        </h3>
        <div className="rounded-2xl bg-white/[0.02] border border-white/[0.06] p-2">
          {builtInPodcasts.map((ep, idx) => (
            <TrackRow
              key={ep.id}
              track={ep}
              index={idx}
              contextQueue={builtInPodcasts}
            />
          ))}
        </div>
      </section>
    </div>
  );
};
