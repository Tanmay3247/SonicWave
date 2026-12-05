import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import { User } from 'firebase/auth';
import {
  CATALOG_ALBUMS,
  CATALOG_ARTISTS,
  CATALOG_TRACKS,
  CURATED_PLAYLISTS,
  resolveCatalogTrackAudio,
} from '../data/catalog';
import {
  clearDriveAccessToken,
  getDriveAccessToken,
  signInWithGoogleAndDrive,
  signOutSonicWave,
  subscribeAuth,
} from '../lib/firebase';
import {
  fetchAllSyncedCollections,
  remoteClearListeningDays,
  remoteDeletePlaylist,
  remoteLogRecentlyPlayed,
  remoteLogSearchQuery,
  remoteToggleFollowedArtist,
  remoteToggleLikedTrack,
  remoteToggleSavedAlbum,
  remoteUpsertListeningDay,
  remoteUpsertPlaylist,
  sanitizeFirestoreId,
  updateRemoteUserProfile,
} from '../lib/firestoreSync';
import {
  fetchDriveAudioBlob,
  listGoogleDriveAudioFiles,
  resolveGoogleDriveAudioUrl,
} from '../lib/googleDrive';
import {
  cacheTracksMetadata,
  createDefaultGuestState,
  getOfflineAudioBlob,
  listOfflineAudioEntries,
  loadCachedTracksMap,
  loadGuestState,
  removeOfflineAudio,
  saveGuestState,
  saveOfflineAudioBlob,
} from '../lib/offlineDb';
import { generateSynthWavBlob } from '../lib/synthAudio';
import {
  Album,
  Artist,
  GuestLibraryState,
  ListeningDay,
  NavSection,
  OfflineAudioEntry,
  Playlist,
  RecentlyPlayedEntry,
  RepeatMode,
  SearchHistoryEntry,
  Track,
  UserProfile,
} from '../types/music';

export function getDateKey(date = new Date()): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

interface SonicWaveContextValue {
  // Navigation & layout
  activeSection: NavSection;
  setActiveSection: (s: NavSection) => void;
  selectedPlaylistId: string | null;
  setSelectedPlaylistId: (id: string | null) => void;
  selectedAlbumId: string | null;
  setSelectedAlbumId: (id: string | null) => void;
  selectedArtistId: string | null;
  setSelectedArtistId: (id: string | null) => void;
  queuePanelOpen: boolean;
  setQueuePanelOpen: React.Dispatch<React.SetStateAction<boolean>>;
  mobileExpandedPlayer: boolean;
  setMobileExpandedPlayer: React.Dispatch<React.SetStateAction<boolean>>;
  searchQuery: string;
  setSearchQuery: (q: string) => void;

  // Auth & Sync
  authReady: boolean;
  user: User | null;
  isGuest: boolean;
  hasDriveToken: boolean;
  syncing: boolean;
  toastMessage: string | null;
  showToast: (msg: string) => void;
  signInGoogle: () => Promise<void>;
  signOutUser: () => Promise<void>;

  // Catalog & Track Resolution
  trackMap: Record<string, Track>;
  registerTracks: (tracks: Track[]) => void;
  driveTracks: Track[];
  driveLoading: boolean;
  driveError: string | null;
  refreshDriveFiles: () => Promise<void>;

  // Library State
  profile: UserProfile;
  playlists: Playlist[];
  likedTrackIds: string[];
  savedAlbumIds: string[];
  followedArtistIds: string[];
  recentlyPlayed: RecentlyPlayedEntry[];
  searchHistory: SearchHistoryEntry[];
  listeningDays: Record<string, ListeningDay>;
  genreMs: Record<string, number>;
  artistMs: Record<string, number>;
  offlineEntries: Record<string, OfflineAudioEntry>;

  // Library Mutations
  toggleLikeTrack: (track: Track) => Promise<void>;
  toggleSaveAlbum: (album: Album) => Promise<void>;
  toggleFollowArtist: (artist: Artist) => Promise<void>;
  createPlaylist: (name: string, description: string, initialTrack?: Track) => Promise<Playlist>;
  addTrackToPlaylist: (playlistId: string, track: Track) => Promise<void>;
  removeTrackFromPlaylist: (playlistId: string, trackId: string) => Promise<void>;
  deletePlaylist: (playlistId: string) => Promise<void>;
  logSearchQuery: (query: string) => Promise<void>;
  updateProfile: (
    patch: Partial<Pick<UserProfile, 'displayName' | 'bio' | 'audioQuality' | 'autoplayEnabled' | 'crossfadeSeconds'>>,
  ) => Promise<void>;
  resetListeningStats: () => Promise<void>;

  // Offline & Download
  downloadingTrackIds: Record<string, boolean>;
  downloadTrackOffline: (track: Track) => Promise<void>;
  removeTrackOffline: (trackId: string) => Promise<void>;
  saveTrackToDevice: (track: Track) => Promise<void>;

  // Audio Player State & Controls
  queue: Track[];
  queueIndex: number;
  currentTrack: Track | null;
  isPlaying: boolean;
  isBuffering: boolean;
  audioError: string | null;
  currentTime: number;
  duration: number;
  volume: number;
  isMuted: boolean;
  shuffle: boolean;
  repeatMode: RepeatMode;
  playTrack: (track: Track, newQueue?: Track[]) => Promise<void>;
  playQueue: (tracks: Track[], startIndex?: number) => Promise<void>;
  togglePlay: () => Promise<void>;
  playNext: () => Promise<void>;
  playPrevious: () => Promise<void>;
  seekTo: (seconds: number) => void;
  setVolume: (vol: number) => void;
  toggleMute: () => void;
  toggleShuffle: () => void;
  cycleRepeat: () => void;
  addToQueue: (track: Track) => void;
  playNextInQueue: (track: Track) => void;
  removeFromQueue: (index: number) => void;
  jumpToQueueIndex: (index: number) => Promise<void>;
  clearQueue: () => void;
}

const SonicWaveContext = createContext<SonicWaveContextValue | null>(null);

export function SonicWaveProvider({ children }: { children: React.ReactNode }) {
  const [activeSection, setActiveSection] = useState<NavSection>('home');
  const [selectedPlaylistId, setSelectedPlaylistId] = useState<string | null>(null);
  const [selectedAlbumId, setSelectedAlbumId] = useState<string | null>(null);
  const [selectedArtistId, setSelectedArtistId] = useState<string | null>(null);
  const [queuePanelOpen, setQueuePanelOpen] = useState(true);
  const [mobileExpandedPlayer, setMobileExpandedPlayer] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');

  // Auth & Sync
  const [authReady, setAuthReady] = useState(false);
  const [user, setUser] = useState<User | null>(null);
  const [hasDriveToken, setHasDriveToken] = useState(false);
  const [syncing, setSyncing] = useState(false);
  const [toastMessage, setToastMessage] = useState<string | null>(null);
  const toastTimerRef = useRef<number | null>(null);

  const showToast = useCallback((msg: string) => {
    setToastMessage(msg);
    if (toastTimerRef.current) {
      window.clearTimeout(toastTimerRef.current);
    }
    toastTimerRef.current = window.setTimeout(() => {
      setToastMessage(null);
    }, 3200);
  }, []);

  // Guest / Active Library State
  const [libraryState, setLibraryState] = useState<GuestLibraryState>(() =>
    createDefaultGuestState(),
  );
  const [guestLoaded, setGuestLoaded] = useState(false);

  // Track registry
  const [trackMap, setTrackMap] = useState<Record<string, Track>>(() => {
    const initial: Record<string, Track> = {};
    for (const t of CATALOG_TRACKS) {
      initial[t.id] = t;
    }
    return initial;
  });

  // Google Drive State
  const [driveTracks, setDriveTracks] = useState<Track[]>([]);
  const [driveLoading, setDriveLoading] = useState(false);
  const [driveError, setDriveError] = useState<string | null>(null);

  // Offline Downloads
  const [offlineEntries, setOfflineEntries] = useState<Record<string, OfflineAudioEntry>>({});
  const [downloadingTrackIds, setDownloadingTrackIds] = useState<Record<string, boolean>>({});
  const offlineUrlCacheRef = useRef<Map<string, string>>(new Map());

  // Audio Player State
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const [queue, setQueue] = useState<Track[]>(() => CATALOG_TRACKS.slice(0, 6));
  const [queueIndex, setQueueIndex] = useState<number>(0);
  const [isPlaying, setIsPlaying] = useState(false);
  const [isBuffering, setIsBuffering] = useState(false);
  const [audioError, setAudioError] = useState<string | null>(null);
  const [currentTime, setCurrentTime] = useState(0);
  const [duration, setDuration] = useState(CATALOG_TRACKS[0]?.durationSec ?? 42);
  const [volume, setVolumeState] = useState(0.82);
  const [isMuted, setIsMuted] = useState(false);
  const [shuffle, setShuffle] = useState(false);
  const [repeatMode, setRepeatMode] = useState<RepeatMode>('off');

  const currentTrack = queue[queueIndex] ?? null;

  const registerTracks = useCallback((tracks: Track[]) => {
    if (tracks.length === 0) return;
    setTrackMap((prev) => {
      const next = { ...prev };
      for (const t of tracks) {
        next[t.id] = t;
      }
      return next;
    });
    void cacheTracksMetadata(tracks);
  }, []);

  // Load local IndexedDB guest state & cached track metadata on boot
  useEffect(() => {
    let active = true;
    (async () => {
      const [guest, cachedMap, offlineList] = await Promise.all([
        loadGuestState(),
        loadCachedTracksMap(),
        listOfflineAudioEntries(),
      ]);
      if (!active) return;
      setLibraryState(guest);
      setGuestLoaded(true);
      setTrackMap((prev) => ({ ...cachedMap, ...prev }));
      const offMap: Record<string, OfflineAudioEntry> = {};
      for (const item of offlineList) offMap[item.trackId] = item;
      setOfflineEntries(offMap);
    })();
    return () => {
      active = false;
    };
  }, []);

  // Persist guest state locally whenever it changes (even while signed in, keeps local stats/genre/artist breakdown)
  useEffect(() => {
    if (!guestLoaded) return;
    const timer = window.setTimeout(() => {
      void saveGuestState(libraryState);
    }, 300);
    return () => window.clearTimeout(timer);
  }, [libraryState, guestLoaded]);

  // Subscribe to Firebase Auth state
  useEffect(() => {
    const unsub = subscribeAuth((authUser, driveToken) => {
      setUser(authUser);
      setHasDriveToken(Boolean(driveToken));
      setAuthReady(true);
    });
    return unsub;
  }, []);

  // Sync collections from Firestore when signed in
  useEffect(() => {
    if (!authReady || !user) return;
    let active = true;
    setSyncing(true);
    fetchAllSyncedCollections(user)
      .then((snap) => {
        if (!active) return;
        setLibraryState((prev) => ({
          ...prev,
          profile: snap.profile,
          playlists: snap.playlists,
          likedTrackIds: snap.likedTrackIds,
          savedAlbumIds: snap.savedAlbumIds,
          followedArtistIds: snap.followedArtistIds,
          recentlyPlayed: snap.recentlyPlayed,
          searchHistory: snap.searchHistory,
          listeningDays:
            Object.keys(snap.listeningDays).length > 0
              ? snap.listeningDays
              : prev.listeningDays,
        }));
      })
      .catch((err) => {
        console.warn('Firestore sync notice:', err);
      })
      .finally(() => {
        if (active) setSyncing(false);
      });
    return () => {
      active = false;
    };
  }, [authReady, user]);

  const refreshDriveFiles = useCallback(async () => {
    setDriveLoading(true);
    setDriveError(null);
    try {
      const files = await listGoogleDriveAudioFiles();
      setDriveTracks(files);
      registerTracks(files);
    } catch (err) {
      const msg = err instanceof Error ? err.message : String(err);
      if (msg === 'AUTH_REQUIRED') {
        clearDriveAccessToken();
        setHasDriveToken(false);
        setDriveError('Connect Google Drive permission to list and stream your audio files.');
      } else {
        setDriveError(msg);
      }
    } finally {
      setDriveLoading(false);
    }
  }, [registerTracks]);

  const signInGoogle = useCallback(async () => {
    try {
      const { user: signedUser, accessToken, redirected } = await signInWithGoogleAndDrive();
      if (redirected || !signedUser) {
        showToast('Redirecting to Google Sign-In...');
        return;
      }
      setUser(signedUser);
      setHasDriveToken(Boolean(accessToken));
      showToast(`Signed in as ${signedUser.displayName || signedUser.email}`);
      if (accessToken) {
        void refreshDriveFiles();
      }
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Sign-in cancelled';
      showToast(msg);
    }
  }, [refreshDriveFiles, showToast]);

  const signOutUser = useCallback(async () => {
    await signOutSonicWave();
    setUser(null);
    setHasDriveToken(false);
    setDriveTracks([]);
    const guest = await loadGuestState();
    setLibraryState(guest);
    showToast('Switched to Guest Mode');
  }, [showToast]);

  // Create persistent HTMLAudioElement once
  useEffect(() => {
    const audio = new Audio();
    audio.preload = 'metadata';
    audio.volume = 0.82;
    audioRef.current = audio;

    return () => {
      audio.pause();
      audio.src = '';
    };
  }, []);

  // Listening stats accumulator (counts real playback seconds while audio plays)
  const pendingSyncRef = useRef(false);
  const libraryRef = useRef(libraryState);
  libraryRef.current = libraryState;

  const flushTodayStatsToFirestore = useCallback(() => {
    if (!user || !pendingSyncRef.current) return;
    const todayKey = getDateKey();
    const today = libraryRef.current.listeningDays[todayKey];
    if (!today) return;
    pendingSyncRef.current = false;
    void remoteUpsertListeningDay(user.uid, today).catch(() => {});
  }, [user]);

  useEffect(() => {
    const interval = window.setInterval(() => {
      const audio = audioRef.current;
      if (!audio || audio.paused || audio.ended || !currentTrack) return;

      const todayKey = getDateKey();
      const now = Date.now();
      setLibraryState((prev) => {
        const existingDay = prev.listeningDays[todayKey] || {
          userId: user?.uid || 'guest_local',
          dateKey: todayKey,
          listeningMs: 0,
          tracksPlayed: 0,
          updatedAt: now,
        };
        const genre = currentTrack.genre || 'Music';
        const artist = currentTrack.artistName || 'Unknown';
        return {
          ...prev,
          listeningDays: {
            ...prev.listeningDays,
            [todayKey]: {
              ...existingDay,
              listeningMs: existingDay.listeningMs + 1000,
              updatedAt: now,
            },
          },
          genreMs: {
            ...prev.genreMs,
            [genre]: (prev.genreMs[genre] || 0) + 1000,
          },
          artistMs: {
            ...prev.artistMs,
            [artist]: (prev.artistMs[artist] || 0) + 1000,
          },
        };
      });
      pendingSyncRef.current = true;
    }, 1000);

    return () => window.clearInterval(interval);
  }, [currentTrack, user]);

  useEffect(() => {
    const syncInterval = window.setInterval(() => {
      flushTodayStatsToFirestore();
    }, 15000);
    return () => {
      window.clearInterval(syncInterval);
      flushTodayStatsToFirestore();
    };
  }, [flushTodayStatsToFirestore]);

  const recordTrackPlay = useCallback(
    (track: Track) => {
      const now = Date.now();
      const todayKey = getDateKey();
      const entryId = `rec_${now}_${sanitizeFirestoreId(track.id).slice(0, 24)}`;
      const entry: RecentlyPlayedEntry = {
        id: entryId,
        userId: user?.uid || 'guest_local',
        trackId: track.id,
        title: track.title,
        artistName: track.artistName,
        playedAt: now,
      };

      setLibraryState((prev) => {
        const deduped = prev.recentlyPlayed.filter((r) => r.trackId !== track.id);
        const existingDay = prev.listeningDays[todayKey] || {
          userId: user?.uid || 'guest_local',
          dateKey: todayKey,
          listeningMs: 0,
          tracksPlayed: 0,
          updatedAt: now,
        };
        return {
          ...prev,
          recentlyPlayed: [entry, ...deduped].slice(0, 50),
          listeningDays: {
            ...prev.listeningDays,
            [todayKey]: {
              ...existingDay,
              tracksPlayed: existingDay.tracksPlayed + 1,
              updatedAt: now,
            },
          },
        };
      });
      pendingSyncRef.current = true;

      if (user) {
        void remoteLogRecentlyPlayed(user.uid, entry).catch(() => {});
      }
    },
    [user],
  );

  const resolveAudioSource = useCallback(async (track: Track): Promise<string> => {
    // 1. Check IndexedDB offline audio cache first
    const cachedBlobUrl = offlineUrlCacheRef.current.get(track.id);
    if (cachedBlobUrl) return cachedBlobUrl;
    const offlineBlob = await getOfflineAudioBlob(track.id);
    if (offlineBlob) {
      const url = URL.createObjectURL(offlineBlob);
      offlineUrlCacheRef.current.set(track.id, url);
      return url;
    }

    // 2. Google Drive authenticated fetch -> Blob URL
    if (track.source === 'drive' && track.driveFileId) {
      return await resolveGoogleDriveAudioUrl(track.driveFileId);
    }

    // 3. Built-in catalog or podcast synth audio
    if (track.source === 'catalog' || (track.source === 'podcast' && track.audioUrl.startsWith('synth://'))) {
      return resolveCatalogTrackAudio(track);
    }

    // 4. Online iTunes preview or HTTPS stream
    return track.audioUrl;
  }, []);

  const startPlaybackForTrack = useCallback(
    async (track: Track) => {
      const audio = audioRef.current;
      if (!audio) return;

      setAudioError(null);
      setIsBuffering(true);
      setCurrentTime(0);
      setDuration(track.durationSec || 30);

      try {
        const src = await resolveAudioSource(track);
        audio.src = src;
        audio.volume = isMuted ? 0 : volume;
        await audio.play();
        setIsPlaying(true);
        setIsBuffering(false);
        recordTrackPlay(track);
      } catch (err) {
        const msg = err instanceof Error ? err.message : 'Unable to play this track';
        setAudioError(msg);
        setIsPlaying(false);
        setIsBuffering(false);
        showToast(msg);
      }
    },
    [isMuted, recordTrackPlay, resolveAudioSource, showToast, volume],
  );

  const playQueue = useCallback(
    async (tracks: Track[], startIndex = 0) => {
      if (tracks.length === 0) return;
      const safeIndex = Math.max(0, Math.min(startIndex, tracks.length - 1));
      registerTracks(tracks);
      setQueue(tracks);
      setQueueIndex(safeIndex);
      await startPlaybackForTrack(tracks[safeIndex]);
    },
    [registerTracks, startPlaybackForTrack],
  );

  const playTrack = useCallback(
    async (track: Track, newQueue?: Track[]) => {
      registerTracks([track, ...(newQueue || [])]);
      if (newQueue && newQueue.length > 0) {
        const idx = newQueue.findIndex((t) => t.id === track.id);
        setQueue(newQueue);
        setQueueIndex(idx >= 0 ? idx : 0);
      } else {
        const existingIdx = queue.findIndex((t) => t.id === track.id);
        if (existingIdx >= 0) {
          setQueueIndex(existingIdx);
        } else {
          const nextQueue = [track, ...queue];
          setQueue(nextQueue);
          setQueueIndex(0);
        }
      }
      await startPlaybackForTrack(track);
    },
    [queue, registerTracks, startPlaybackForTrack],
  );

  const togglePlay = useCallback(async () => {
    const audio = audioRef.current;
    if (!audio || !currentTrack) return;

    if (!audio.src) {
      await startPlaybackForTrack(currentTrack);
      return;
    }

    if (audio.paused) {
      try {
        await audio.play();
        setIsPlaying(true);
      } catch (err) {
        const msg = err instanceof Error ? err.message : 'Playback blocked';
        showToast(msg);
      }
    } else {
      audio.pause();
      setIsPlaying(false);
      flushTodayStatsToFirestore();
    }
  }, [currentTrack, flushTodayStatsToFirestore, showToast, startPlaybackForTrack]);

  const playNext = useCallback(async () => {
    if (queue.length === 0) return;
    if (repeatMode === 'one' && currentTrack) {
      const audio = audioRef.current;
      if (audio) {
        audio.currentTime = 0;
        await audio.play();
        setIsPlaying(true);
        return;
      }
    }

    let nextIdx = queueIndex + 1;
    if (shuffle && queue.length > 1) {
      do {
        nextIdx = Math.floor(Math.random() * queue.length);
      } while (nextIdx === queueIndex);
    } else if (nextIdx >= queue.length) {
      if (repeatMode === 'all' || libraryState.profile.autoplayEnabled) {
        nextIdx = 0;
      } else {
        setIsPlaying(false);
        return;
      }
    }

    setQueueIndex(nextIdx);
    await startPlaybackForTrack(queue[nextIdx]);
  }, [
    currentTrack,
    libraryState.profile.autoplayEnabled,
    queue,
    queueIndex,
    repeatMode,
    shuffle,
    startPlaybackForTrack,
  ]);

  const playPrevious = useCallback(async () => {
    const audio = audioRef.current;
    if (audio && audio.currentTime > 3) {
      audio.currentTime = 0;
      setCurrentTime(0);
      return;
    }
    if (queue.length === 0) return;
    const prevIdx = queueIndex - 1 < 0 ? queue.length - 1 : queueIndex - 1;
    setQueueIndex(prevIdx);
    await startPlaybackForTrack(queue[prevIdx]);
  }, [queue, queueIndex, startPlaybackForTrack]);

  // Wire HTML5 audio events
  useEffect(() => {
    const audio = audioRef.current;
    if (!audio) return;

    const onTimeUpdate = () => setCurrentTime(audio.currentTime || 0);
    const onDurationChange = () => {
      if (Number.isFinite(audio.duration) && audio.duration > 0) {
        setDuration(audio.duration);
      }
    };
    const onPlay = () => setIsPlaying(true);
    const onPause = () => setIsPlaying(false);
    const onWaiting = () => setIsBuffering(true);
    const onCanPlay = () => setIsBuffering(false);
    const onEnded = () => {
      void playNext();
    };

    audio.addEventListener('timeupdate', onTimeUpdate);
    audio.addEventListener('durationchange', onDurationChange);
    audio.addEventListener('play', onPlay);
    audio.addEventListener('pause', onPause);
    audio.addEventListener('waiting', onWaiting);
    audio.addEventListener('canplay', onCanPlay);
    audio.addEventListener('ended', onEnded);

    return () => {
      audio.removeEventListener('timeupdate', onTimeUpdate);
      audio.removeEventListener('durationchange', onDurationChange);
      audio.removeEventListener('play', onPlay);
      audio.removeEventListener('pause', onPause);
      audio.removeEventListener('waiting', onWaiting);
      audio.removeEventListener('canplay', onCanPlay);
      audio.removeEventListener('ended', onEnded);
    };
  }, [playNext]);

  const seekTo = useCallback((seconds: number) => {
    const audio = audioRef.current;
    if (!audio) return;
    const clamped = Math.max(0, Math.min(seconds, audio.duration || duration || 0));
    audio.currentTime = clamped;
    setCurrentTime(clamped);
  }, [duration]);

  const setVolume = useCallback((vol: number) => {
    const clamped = Math.max(0, Math.min(1, vol));
    setVolumeState(clamped);
    setIsMuted(clamped === 0);
    if (audioRef.current) {
      audioRef.current.volume = clamped;
    }
  }, []);

  const toggleMute = useCallback(() => {
    setIsMuted((prev) => {
      const next = !prev;
      if (audioRef.current) {
        audioRef.current.volume = next ? 0 : volume;
      }
      return next;
    });
  }, [volume]);

  const toggleShuffle = useCallback(() => {
    setShuffle((prev) => !prev);
  }, []);

  const cycleRepeat = useCallback(() => {
    setRepeatMode((prev) => (prev === 'off' ? 'all' : prev === 'all' ? 'one' : 'off'));
  }, []);

  const addToQueue = useCallback(
    (track: Track) => {
      registerTracks([track]);
      setQueue((prev) => [...prev, track]);
      showToast(`Added "${track.title}" to queue`);
    },
    [registerTracks, showToast],
  );

  const playNextInQueue = useCallback(
    (track: Track) => {
      registerTracks([track]);
      setQueue((prev) => {
        const copy = [...prev];
        copy.splice(queueIndex + 1, 0, track);
        return copy;
      });
      showToast(`Playing "${track.title}" next`);
    },
    [queueIndex, registerTracks, showToast],
  );

  const removeFromQueue = useCallback(
    (index: number) => {
      setQueue((prev) => {
        if (prev.length <= 1) return prev;
        const copy = [...prev];
        copy.splice(index, 1);
        return copy;
      });
      if (index < queueIndex) {
        setQueueIndex((i) => Math.max(0, i - 1));
      }
    },
    [queueIndex],
  );

  const jumpToQueueIndex = useCallback(
    async (index: number) => {
      if (index < 0 || index >= queue.length) return;
      setQueueIndex(index);
      await startPlaybackForTrack(queue[index]);
    },
    [queue, startPlaybackForTrack],
  );

  const clearQueue = useCallback(() => {
    if (!currentTrack) return;
    setQueue([currentTrack]);
    setQueueIndex(0);
    showToast('Cleared upcoming queue');
  }, [currentTrack, showToast]);

  // Library Mutations
  const toggleLikeTrack = useCallback(
    async (track: Track) => {
      registerTracks([track]);
      const isLiked = libraryState.likedTrackIds.includes(track.id);
      const nextLiked = !isLiked;
      setLibraryState((prev) => ({
        ...prev,
        likedTrackIds: nextLiked
          ? [track.id, ...prev.likedTrackIds.filter((id) => id !== track.id)]
          : prev.likedTrackIds.filter((id) => id !== track.id),
      }));
      showToast(nextLiked ? `Saved "${track.title}" to Liked Songs` : `Removed "${track.title}" from Liked Songs`);

      if (user) {
        void remoteToggleLikedTrack(user.uid, track, nextLiked).catch(() => {});
      }
    },
    [libraryState.likedTrackIds, registerTracks, showToast, user],
  );

  const toggleSaveAlbum = useCallback(
    async (album: Album) => {
      const isSaved = libraryState.savedAlbumIds.includes(album.id);
      const nextSaved = !isSaved;
      setLibraryState((prev) => ({
        ...prev,
        savedAlbumIds: nextSaved
          ? [album.id, ...prev.savedAlbumIds.filter((id) => id !== album.id)]
          : prev.savedAlbumIds.filter((id) => id !== album.id),
      }));
      showToast(nextSaved ? `Saved "${album.title}"` : `Removed "${album.title}" from Albums`);

      if (user) {
        void remoteToggleSavedAlbum(
          user.uid,
          { albumId: album.id, title: album.title, artistName: album.artistName },
          nextSaved,
        ).catch(() => {});
      }
    },
    [libraryState.savedAlbumIds, showToast, user],
  );

  const toggleFollowArtist = useCallback(
    async (artist: Artist) => {
      const isFollowed = libraryState.followedArtistIds.includes(artist.id);
      const nextFollowed = !isFollowed;
      setLibraryState((prev) => ({
        ...prev,
        followedArtistIds: nextFollowed
          ? [artist.id, ...prev.followedArtistIds.filter((id) => id !== artist.id)]
          : prev.followedArtistIds.filter((id) => id !== artist.id),
      }));
      showToast(nextFollowed ? `Following ${artist.name}` : `Unfollowed ${artist.name}`);

      if (user) {
        void remoteToggleFollowedArtist(
          user.uid,
          { artistId: artist.id, name: artist.name },
          nextFollowed,
        ).catch(() => {});
      }
    },
    [libraryState.followedArtistIds, showToast, user],
  );

  const createPlaylist = useCallback(
    async (name: string, description: string, initialTrack?: Track): Promise<Playlist> => {
      const now = Date.now();
      const playlist: Playlist = {
        id: `pl_${now}`,
        userId: user?.uid || 'guest_local',
        name: name.trim().slice(0, 120) || 'My Playlist',
        description: description.trim().slice(0, 500),
        coverKey: initialTrack?.coverUrl || '/src/assets/images/cover_midnight_echoes_1796486089177.jpg',
        trackIds: initialTrack ? [initialTrack.id] : [],
        createdAt: now,
        updatedAt: now,
      };
      if (initialTrack) registerTracks([initialTrack]);
      setLibraryState((prev) => ({
        ...prev,
        playlists: [playlist, ...prev.playlists],
      }));
      showToast(`Created playlist "${playlist.name}"`);

      if (user) {
        void remoteUpsertPlaylist(user.uid, playlist).catch(() => {});
      }
      return playlist;
    },
    [registerTracks, showToast, user],
  );

  const addTrackToPlaylist = useCallback(
    async (playlistId: string, track: Track) => {
      registerTracks([track]);
      let updatedPlaylist: Playlist | null = null;
      setLibraryState((prev) => ({
        ...prev,
        playlists: prev.playlists.map((pl) => {
          if (pl.id !== playlistId) return pl;
          if (pl.trackIds.includes(track.id)) {
            updatedPlaylist = pl;
            return pl;
          }
          updatedPlaylist = {
            ...pl,
            trackIds: [...pl.trackIds, track.id],
            coverKey: pl.coverKey || track.coverUrl,
            updatedAt: Date.now(),
          };
          return updatedPlaylist;
        }),
      }));
      showToast(`Added "${track.title}" to playlist`);
      if (user && updatedPlaylist) {
        void remoteUpsertPlaylist(user.uid, updatedPlaylist).catch(() => {});
      }
    },
    [registerTracks, showToast, user],
  );

  const removeTrackFromPlaylist = useCallback(
    async (playlistId: string, trackId: string) => {
      let updatedPlaylist: Playlist | null = null;
      setLibraryState((prev) => ({
        ...prev,
        playlists: prev.playlists.map((pl) => {
          if (pl.id !== playlistId) return pl;
          updatedPlaylist = {
            ...pl,
            trackIds: pl.trackIds.filter((id) => id !== trackId),
            updatedAt: Date.now(),
          };
          return updatedPlaylist;
        }),
      }));
      if (user && updatedPlaylist) {
        void remoteUpsertPlaylist(user.uid, updatedPlaylist).catch(() => {});
      }
    },
    [user],
  );

  const deletePlaylist = useCallback(
    async (playlistId: string) => {
      setLibraryState((prev) => ({
        ...prev,
        playlists: prev.playlists.filter((pl) => pl.id !== playlistId),
      }));
      if (selectedPlaylistId === playlistId) {
        setSelectedPlaylistId(null);
      }
      showToast('Deleted playlist');
      if (user) {
        void remoteDeletePlaylist(user.uid, playlistId).catch(() => {});
      }
    },
    [selectedPlaylistId, showToast, user],
  );

  const logSearchQuery = useCallback(
    async (q: string) => {
      const cleaned = q.trim().slice(0, 200);
      if (!cleaned) return;
      const now = Date.now();
      const entry: SearchHistoryEntry = {
        id: `sh_${now}`,
        userId: user?.uid || 'guest_local',
        query: cleaned,
        searchedAt: now,
      };
      setLibraryState((prev) => ({
        ...prev,
        searchHistory: [
          entry,
          ...prev.searchHistory.filter((s) => s.query.toLowerCase() !== cleaned.toLowerCase()),
        ].slice(0, 20),
      }));
      if (user) {
        void remoteLogSearchQuery(user.uid, entry).catch(() => {});
      }
    },
    [user],
  );

  const updateProfile = useCallback(
    async (
      patch: Partial<
        Pick<
          UserProfile,
          'displayName' | 'bio' | 'audioQuality' | 'autoplayEnabled' | 'crossfadeSeconds'
        >
      >,
    ) => {
      setLibraryState((prev) => ({
        ...prev,
        profile: {
          ...prev.profile,
          ...patch,
          updatedAt: Date.now(),
        },
      }));
      showToast('Preferences saved');
      if (user) {
        void updateRemoteUserProfile(user.uid, patch).catch(() => {});
      }
    },
    [showToast, user],
  );

  const resetListeningStats = useCallback(async () => {
    const keys = Object.keys(libraryState.listeningDays);
    setLibraryState((prev) => ({
      ...prev,
      listeningDays: {},
      genreMs: {},
      artistMs: {},
    }));
    showToast('Listening statistics reset');
    if (user && keys.length > 0) {
      void remoteClearListeningDays(user.uid, keys).catch(() => {});
    }
  }, [libraryState.listeningDays, showToast, user]);

  // Offline Download & Device Export
  const getTrackAudioBlob = useCallback(async (track: Track): Promise<Blob> => {
    const existingOffline = await getOfflineAudioBlob(track.id);
    if (existingOffline) return existingOffline;

    if (track.source === 'drive' && track.driveFileId) {
      return await fetchDriveAudioBlob(track.driveFileId);
    }

    if (track.source === 'catalog' || (track.source === 'podcast' && track.audioUrl.startsWith('synth://'))) {
      return generateSynthWavBlob(
        track.id,
        track.durationSec,
        track.synthSeed ?? 1,
        track.bpm ?? 108,
        track.source === 'podcast',
      );
    }

    const res = await fetch(track.audioUrl);
    if (!res.ok) throw new Error('Unable to download audio file');
    return await res.blob();
  }, []);

  const downloadTrackOffline = useCallback(
    async (track: Track) => {
      setDownloadingTrackIds((prev) => ({ ...prev, [track.id]: true }));
      try {
        registerTracks([track]);
        const blob = await getTrackAudioBlob(track);
        const entry = await saveOfflineAudioBlob(track, blob);
        setOfflineEntries((prev) => ({ ...prev, [track.id]: entry }));
        showToast(`Cached "${track.title}" for offline playback`);
      } catch (err) {
        const msg = err instanceof Error ? err.message : 'Offline download failed';
        showToast(msg);
      } finally {
        setDownloadingTrackIds((prev) => {
          const copy = { ...prev };
          delete copy[track.id];
          return copy;
        });
      }
    },
    [getTrackAudioBlob, registerTracks, showToast],
  );

  const removeTrackOffline = useCallback(
    async (trackId: string) => {
      await removeOfflineAudio(trackId);
      const cachedUrl = offlineUrlCacheRef.current.get(trackId);
      if (cachedUrl) {
        URL.revokeObjectURL(cachedUrl);
        offlineUrlCacheRef.current.delete(trackId);
      }
      setOfflineEntries((prev) => {
        const copy = { ...prev };
        delete copy[trackId];
        return copy;
      });
      showToast('Removed offline copy');
    },
    [showToast],
  );

  const saveTrackToDevice = useCallback(
    async (track: Track) => {
      setDownloadingTrackIds((prev) => ({ ...prev, [track.id]: true }));
      try {
        const blob = await getTrackAudioBlob(track);
        const ext = blob.type.includes('wav')
          ? 'wav'
          : blob.type.includes('mp4') || blob.type.includes('m4a')
            ? 'm4a'
            : blob.type.includes('flac')
              ? 'flac'
              : blob.type.includes('ogg')
                ? 'ogg'
                : 'mp3';
        const safeName = `${track.artistName} - ${track.title}`.replace(/[\\/:*?"<>|]/g, '_');
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = `${safeName}.${ext}`;
        document.body.appendChild(a);
        a.click();
        a.remove();
        window.setTimeout(() => URL.revokeObjectURL(url), 4000);
        showToast(`Saved "${safeName}.${ext}" to device`);
      } catch (err) {
        const msg = err instanceof Error ? err.message : 'Download failed';
        showToast(msg);
      } finally {
        setDownloadingTrackIds((prev) => {
          const copy = { ...prev };
          delete copy[track.id];
          return copy;
        });
      }
    },
    [getTrackAudioBlob, showToast],
  );

  // Media Session API for hardware media keys & OS lock screen
  useEffect(() => {
    if (!('mediaSession' in navigator) || !currentTrack) return;
    try {
      navigator.mediaSession.metadata = new MediaMetadata({
        title: currentTrack.title,
        artist: currentTrack.artistName,
        album: currentTrack.albumTitle,
        artwork: currentTrack.coverUrl
          ? [{ src: currentTrack.coverUrl, sizes: '512x512', type: 'image/jpeg' }]
          : [],
      });
      navigator.mediaSession.playbackState = isPlaying ? 'playing' : 'paused';
      navigator.mediaSession.setActionHandler('play', () => void togglePlay());
      navigator.mediaSession.setActionHandler('pause', () => void togglePlay());
      navigator.mediaSession.setActionHandler('nexttrack', () => void playNext());
      navigator.mediaSession.setActionHandler('previoustrack', () => void playPrevious());
      navigator.mediaSession.setActionHandler('seekto', (details) => {
        if (typeof details.seekTime === 'number') seekTo(details.seekTime);
      });
      navigator.mediaSession.setActionHandler('seekbackward', () => {
        seekTo(Math.max(0, currentTime - 10));
      });
      navigator.mediaSession.setActionHandler('seekforward', () => {
        seekTo(Math.min(duration, currentTime + 10));
      });
    } catch {
      // Ignore unsupported MediaSession actions
    }
  }, [currentTrack, currentTime, duration, isPlaying, playNext, playPrevious, seekTo, togglePlay]);

  // Global keyboard shortcuts (Space / Ctrl+P, Ctrl+N, Ctrl+B, Ctrl+L, Ctrl+M)
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      const isTyping =
        target &&
        (target.tagName === 'INPUT' ||
          target.tagName === 'TEXTAREA' ||
          target.tagName === 'SELECT' ||
          target.isContentEditable);
      if (isTyping) return;

      const key = e.key.toLowerCase();
      if (e.code === 'Space' && !e.ctrlKey && !e.metaKey && !e.altKey) {
        e.preventDefault();
        void togglePlay();
        return;
      }
      if ((e.ctrlKey || e.metaKey) && key === 'p') {
        e.preventDefault();
        void togglePlay();
      } else if ((e.ctrlKey || e.metaKey) && key === 'n') {
        e.preventDefault();
        void playNext();
      } else if ((e.ctrlKey || e.metaKey) && key === 'b') {
        e.preventDefault();
        void playPrevious();
      } else if ((e.ctrlKey || e.metaKey) && key === 'l') {
        e.preventDefault();
        if (currentTrack) void toggleLikeTrack(currentTrack);
      } else if ((e.ctrlKey || e.metaKey) && key === 'm') {
        e.preventDefault();
        toggleMute();
      }
    };

    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [currentTrack, playNext, playPrevious, toggleLikeTrack, toggleMute, togglePlay]);

  const value = useMemo<SonicWaveContextValue>(
    () => ({
      activeSection,
      setActiveSection,
      selectedPlaylistId,
      setSelectedPlaylistId,
      selectedAlbumId,
      setSelectedAlbumId,
      selectedArtistId,
      setSelectedArtistId,
      queuePanelOpen,
      setQueuePanelOpen,
      mobileExpandedPlayer,
      setMobileExpandedPlayer,
      searchQuery,
      setSearchQuery,
      authReady,
      user,
      isGuest: !user,
      hasDriveToken,
      syncing,
      toastMessage,
      showToast,
      signInGoogle,
      signOutUser,
      trackMap,
      registerTracks,
      driveTracks,
      driveLoading,
      driveError,
      refreshDriveFiles,
      profile: libraryState.profile,
      playlists: libraryState.playlists,
      likedTrackIds: libraryState.likedTrackIds,
      savedAlbumIds: libraryState.savedAlbumIds,
      followedArtistIds: libraryState.followedArtistIds,
      recentlyPlayed: libraryState.recentlyPlayed,
      searchHistory: libraryState.searchHistory,
      listeningDays: libraryState.listeningDays,
      genreMs: libraryState.genreMs,
      artistMs: libraryState.artistMs,
      offlineEntries,
      toggleLikeTrack,
      toggleSaveAlbum,
      toggleFollowArtist,
      createPlaylist,
      addTrackToPlaylist,
      removeTrackFromPlaylist,
      deletePlaylist,
      logSearchQuery,
      updateProfile,
      resetListeningStats,
      downloadingTrackIds,
      downloadTrackOffline,
      removeTrackOffline,
      saveTrackToDevice,
      queue,
      queueIndex,
      currentTrack,
      isPlaying,
      isBuffering,
      audioError,
      currentTime,
      duration,
      volume,
      isMuted,
      shuffle,
      repeatMode,
      playTrack,
      playQueue,
      togglePlay,
      playNext,
      playPrevious,
      seekTo,
      setVolume,
      toggleMute,
      toggleShuffle,
      cycleRepeat,
      addToQueue,
      playNextInQueue,
      removeFromQueue,
      jumpToQueueIndex,
      clearQueue,
    }),
    [
      activeSection,
      addToQueue,
      addTrackToPlaylist,
      audioError,
      authReady,
      clearQueue,
      createPlaylist,
      currentTime,
      currentTrack,
      cycleRepeat,
      deletePlaylist,
      downloadTrackOffline,
      downloadingTrackIds,
      driveError,
      driveLoading,
      driveTracks,
      duration,
      hasDriveToken,
      isBuffering,
      isMuted,
      isPlaying,
      jumpToQueueIndex,
      libraryState,
      logSearchQuery,
      mobileExpandedPlayer,
      offlineEntries,
      playNext,
      playNextInQueue,
      playPrevious,
      playQueue,
      playTrack,
      queue,
      queueIndex,
      queuePanelOpen,
      refreshDriveFiles,
      registerTracks,
      removeFromQueue,
      removeTrackFromPlaylist,
      removeTrackOffline,
      repeatMode,
      resetListeningStats,
      saveTrackToDevice,
      searchQuery,
      seekTo,
      selectedAlbumId,
      selectedArtistId,
      selectedPlaylistId,
      setVolume,
      showToast,
      shuffle,
      signInGoogle,
      signOutUser,
      syncing,
      toastMessage,
      toggleFollowArtist,
      toggleLikeTrack,
      toggleMute,
      togglePlay,
      toggleSaveAlbum,
      toggleShuffle,
      trackMap,
      updateProfile,
      user,
      volume,
    ],
  );

  return <SonicWaveContext.Provider value={value}>{children}</SonicWaveContext.Provider>;
}

export function useSonicWave(): SonicWaveContextValue {
  const ctx = useContext(SonicWaveContext);
  if (!ctx) {
    throw new Error('useSonicWave must be used inside SonicWaveProvider');
  }
  return ctx;
}

export { CATALOG_ALBUMS, CATALOG_ARTISTS, CATALOG_TRACKS, CURATED_PLAYLISTS };
