import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  limit,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
  Timestamp,
  updateDoc,
  where,
} from 'firebase/firestore';
import { User } from 'firebase/auth';
import {
  AudioQuality,
  FollowedArtistRecord,
  ListeningDay,
  Playlist,
  RecentlyPlayedEntry,
  SavedAlbumRecord,
  SearchHistoryEntry,
  Track,
  UserProfile,
} from '../types/music';
import { db, handleFirestoreError, OperationType } from './firebase';

function parseTimestamp(val: unknown, fallback = Date.now()): number {
  if (!val) return fallback;
  if (typeof val === 'number') return val;
  if (val instanceof Timestamp) return val.toMillis();
  if (typeof (val as { toMillis?: () => number }).toMillis === 'function') {
    return (val as { toMillis: () => number }).toMillis();
  }
  if (typeof val === 'string') {
    const parsed = Date.parse(val);
    return Number.isNaN(parsed) ? fallback : parsed;
  }
  return fallback;
}

export function sanitizeFirestoreId(raw: string): string {
  const cleaned = raw.replace(/[^a-zA-Z0-9_\-]/g, '_').slice(0, 120);
  return cleaned.length > 0 ? cleaned : `id_${Date.now()}`;
}

export interface SyncedUserSnapshot {
  profile: UserProfile;
  playlists: Playlist[];
  likedTrackIds: string[];
  savedAlbumIds: string[];
  followedArtistIds: string[];
  recentlyPlayed: RecentlyPlayedEntry[];
  searchHistory: SearchHistoryEntry[];
  listeningDays: Record<string, ListeningDay>;
}

export async function loadOrCreateUserProfile(user: User): Promise<UserProfile> {
  const uid = user.uid;
  const userRef = doc(db, 'users', uid);
  const path = `users/${uid}`;
  try {
    const snap = await getDoc(userRef);
    if (snap.exists()) {
      const data = snap.data();
      return {
        userId: uid,
        displayName: String(data.displayName || user.displayName || 'SonicWave Listener').slice(0, 120),
        email: String(data.email || user.email || '').slice(0, 254),
        photoUrl: String(data.photoUrl || user.photoURL || '').slice(0, 1024),
        bio: String(data.bio || '').slice(0, 500),
        audioQuality: (['standard', 'high', 'lossless'].includes(data.audioQuality)
          ? data.audioQuality
          : 'high') as AudioQuality,
        autoplayEnabled: typeof data.autoplayEnabled === 'boolean' ? data.autoplayEnabled : true,
        crossfadeSeconds: typeof data.crossfadeSeconds === 'number' ? data.crossfadeSeconds : 2,
        createdAt: parseTimestamp(data.createdAt),
        updatedAt: parseTimestamp(data.updatedAt),
      };
    }

    const newProfile: UserProfile = {
      userId: uid,
      displayName: (user.displayName || user.email?.split('@')[0] || 'SonicWave Listener').slice(0, 120),
      email: (user.email || '').slice(0, 254),
      photoUrl: (user.photoURL || '').slice(0, 1024),
      bio: 'Streaming across desktop & Android with SonicWave.',
      audioQuality: 'high',
      autoplayEnabled: true,
      crossfadeSeconds: 2,
      createdAt: Date.now(),
      updatedAt: Date.now(),
    };

    await setDoc(userRef, {
      userId: uid,
      displayName: newProfile.displayName,
      email: newProfile.email,
      photoUrl: newProfile.photoUrl,
      bio: newProfile.bio,
      audioQuality: newProfile.audioQuality,
      autoplayEnabled: newProfile.autoplayEnabled,
      crossfadeSeconds: newProfile.crossfadeSeconds,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });

    return newProfile;
  } catch (err) {
    handleFirestoreError(err, OperationType.GET, path);
  }
}

export async function updateRemoteUserProfile(
  uid: string,
  patch: Partial<Pick<UserProfile, 'displayName' | 'bio' | 'audioQuality' | 'autoplayEnabled' | 'crossfadeSeconds'>>,
): Promise<void> {
  const path = `users/${uid}`;
  try {
    const cleanPatch: Record<string, unknown> = {
      updatedAt: serverTimestamp(),
    };
    if (patch.displayName !== undefined) {
      cleanPatch.displayName = patch.displayName.trim().slice(0, 120) || 'SonicWave Listener';
    }
    if (patch.bio !== undefined) {
      cleanPatch.bio = patch.bio.slice(0, 500);
    }
    if (patch.audioQuality !== undefined) {
      cleanPatch.audioQuality = patch.audioQuality;
    }
    if (patch.autoplayEnabled !== undefined) {
      cleanPatch.autoplayEnabled = patch.autoplayEnabled;
    }
    if (patch.crossfadeSeconds !== undefined) {
      cleanPatch.crossfadeSeconds = Math.max(0, Math.min(12, Math.round(patch.crossfadeSeconds)));
    }
    await updateDoc(doc(db, 'users', uid), cleanPatch);
  } catch (err) {
    handleFirestoreError(err, OperationType.UPDATE, path);
  }
}

export async function fetchAllSyncedCollections(user: User): Promise<SyncedUserSnapshot> {
  const uid = user.uid;
  const profile = await loadOrCreateUserProfile(user);

  const playlistsPath = `users/${uid}/playlists`;
  const likedPath = `users/${uid}/liked_tracks`;
  const albumsPath = `users/${uid}/saved_albums`;
  const artistsPath = `users/${uid}/followed_artists`;
  const recentPath = `users/${uid}/recently_played`;
  const searchPath = `users/${uid}/search_history`;
  const statsPath = `users/${uid}/listening_days`;

  const [
    playlistsSnap,
    likedSnap,
    albumsSnap,
    artistsSnap,
    recentSnap,
    searchSnap,
    statsSnap,
  ] = await Promise.all([
    getDocs(query(collection(db, playlistsPath), where('userId', '==', uid), limit(100))).catch((e) =>
      handleFirestoreError(e, OperationType.LIST, playlistsPath),
    ),
    getDocs(query(collection(db, likedPath), where('userId', '==', uid), limit(200))).catch((e) =>
      handleFirestoreError(e, OperationType.LIST, likedPath),
    ),
    getDocs(query(collection(db, albumsPath), where('userId', '==', uid), limit(100))).catch((e) =>
      handleFirestoreError(e, OperationType.LIST, albumsPath),
    ),
    getDocs(query(collection(db, artistsPath), where('userId', '==', uid), limit(100))).catch((e) =>
      handleFirestoreError(e, OperationType.LIST, artistsPath),
    ),
    getDocs(
      query(collection(db, recentPath), where('userId', '==', uid), orderBy('playedAt', 'desc'), limit(50)),
    ).catch(async () => {
      // Fallback if composite index on playedAt is not yet created
      try {
        return await getDocs(query(collection(db, recentPath), where('userId', '==', uid), limit(50)));
      } catch (e) {
        handleFirestoreError(e, OperationType.LIST, recentPath);
      }
    }),
    getDocs(
      query(collection(db, searchPath), where('userId', '==', uid), orderBy('searchedAt', 'desc'), limit(30)),
    ).catch(async () => {
      try {
        return await getDocs(query(collection(db, searchPath), where('userId', '==', uid), limit(30)));
      } catch (e) {
        handleFirestoreError(e, OperationType.LIST, searchPath);
      }
    }),
    getDocs(query(collection(db, statsPath), where('userId', '==', uid), limit(400))).catch((e) =>
      handleFirestoreError(e, OperationType.LIST, statsPath),
    ),
  ]);

  const playlists: Playlist[] = playlistsSnap.docs.map((d) => {
    const data = d.data();
    return {
      id: d.id,
      userId: uid,
      name: String(data.name || 'Untitled Playlist').slice(0, 120),
      description: String(data.description || '').slice(0, 500),
      coverKey: String(data.coverKey || ''),
      trackIds: Array.isArray(data.trackIds) ? data.trackIds.map(String) : [],
      createdAt: parseTimestamp(data.createdAt),
      updatedAt: parseTimestamp(data.updatedAt),
    };
  });

  const likedTrackIds = likedSnap.docs.map((d) => String(d.data().trackId || d.id));
  const savedAlbumIds = albumsSnap.docs.map((d) => String(d.data().albumId || d.id));
  const followedArtistIds = artistsSnap.docs.map((d) => String(d.data().artistId || d.id));

  const recentlyPlayed: RecentlyPlayedEntry[] = recentSnap.docs
    .map((d) => {
      const data = d.data();
      return {
        id: d.id,
        userId: uid,
        trackId: String(data.trackId || ''),
        title: String(data.title || ''),
        artistName: String(data.artistName || ''),
        playedAt: parseTimestamp(data.playedAt),
      };
    })
    .filter((r) => Boolean(r.trackId))
    .sort((a, b) => b.playedAt - a.playedAt);

  const searchHistory: SearchHistoryEntry[] = searchSnap.docs
    .map((d) => {
      const data = d.data();
      return {
        id: d.id,
        userId: uid,
        query: String(data.query || ''),
        searchedAt: parseTimestamp(data.searchedAt),
      };
    })
    .filter((s) => Boolean(s.query))
    .sort((a, b) => b.searchedAt - a.searchedAt);

  const listeningDays: Record<string, ListeningDay> = {};
  for (const d of statsSnap.docs) {
    const data = d.data();
    const dateKey = String(data.dateKey || d.id);
    listeningDays[dateKey] = {
      userId: uid,
      dateKey,
      listeningMs: Number(data.listeningMs || 0),
      tracksPlayed: Number(data.tracksPlayed || 0),
      updatedAt: parseTimestamp(data.updatedAt),
    };
  }

  return {
    profile,
    playlists,
    likedTrackIds,
    savedAlbumIds,
    followedArtistIds,
    recentlyPlayed,
    searchHistory,
    listeningDays,
  };
}

export async function remoteUpsertPlaylist(uid: string, playlist: Playlist): Promise<void> {
  const pid = sanitizeFirestoreId(playlist.id);
  const path = `users/${uid}/playlists/${pid}`;
  try {
    const ref = doc(db, 'users', uid, 'playlists', pid);
    const snap = await getDoc(ref);
    if (snap.exists()) {
      await updateDoc(ref, {
        name: playlist.name.slice(0, 120),
        description: playlist.description.slice(0, 500),
        coverKey: playlist.coverKey.slice(0, 256),
        trackIds: playlist.trackIds.slice(0, 250),
        updatedAt: serverTimestamp(),
      });
    } else {
      await setDoc(ref, {
        userId: uid,
        name: playlist.name.slice(0, 120),
        description: playlist.description.slice(0, 500),
        coverKey: playlist.coverKey.slice(0, 256),
        trackIds: playlist.trackIds.slice(0, 250),
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, path);
  }
}

export async function remoteDeletePlaylist(uid: string, playlistId: string): Promise<void> {
  const pid = sanitizeFirestoreId(playlistId);
  const path = `users/${uid}/playlists/${pid}`;
  try {
    await deleteDoc(doc(db, 'users', uid, 'playlists', pid));
  } catch (err) {
    handleFirestoreError(err, OperationType.DELETE, path);
  }
}

export async function remoteToggleLikedTrack(
  uid: string,
  track: Track,
  liked: boolean,
): Promise<void> {
  const tid = sanitizeFirestoreId(track.id);
  const path = `users/${uid}/liked_tracks/${tid}`;
  try {
    const ref = doc(db, 'users', uid, 'liked_tracks', tid);
    if (liked) {
      await setDoc(ref, {
        userId: uid,
        trackId: tid,
        title: track.title.slice(0, 240),
        artistName: track.artistName.slice(0, 200),
        createdAt: serverTimestamp(),
      });
    } else {
      await deleteDoc(ref);
    }
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, path);
  }
}

export async function remoteToggleSavedAlbum(
  uid: string,
  album: Pick<SavedAlbumRecord, 'albumId' | 'title' | 'artistName'>,
  saved: boolean,
): Promise<void> {
  const aid = sanitizeFirestoreId(album.albumId);
  const path = `users/${uid}/saved_albums/${aid}`;
  try {
    const ref = doc(db, 'users', uid, 'saved_albums', aid);
    if (saved) {
      await setDoc(ref, {
        userId: uid,
        albumId: aid,
        title: album.title.slice(0, 240),
        artistName: album.artistName.slice(0, 200),
        createdAt: serverTimestamp(),
      });
    } else {
      await deleteDoc(ref);
    }
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, path);
  }
}

export async function remoteToggleFollowedArtist(
  uid: string,
  artist: Pick<FollowedArtistRecord, 'artistId' | 'name'>,
  followed: boolean,
): Promise<void> {
  const aid = sanitizeFirestoreId(artist.artistId);
  const path = `users/${uid}/followed_artists/${aid}`;
  try {
    const ref = doc(db, 'users', uid, 'followed_artists', aid);
    if (followed) {
      await setDoc(ref, {
        userId: uid,
        artistId: aid,
        name: artist.name.slice(0, 200),
        createdAt: serverTimestamp(),
      });
    } else {
      await deleteDoc(ref);
    }
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, path);
  }
}

export async function remoteLogRecentlyPlayed(
  uid: string,
  entry: RecentlyPlayedEntry,
): Promise<void> {
  const eid = sanitizeFirestoreId(entry.id);
  const path = `users/${uid}/recently_played/${eid}`;
  try {
    await setDoc(doc(db, 'users', uid, 'recently_played', eid), {
      userId: uid,
      trackId: sanitizeFirestoreId(entry.trackId),
      title: entry.title.slice(0, 240),
      artistName: entry.artistName.slice(0, 200),
      playedAt: serverTimestamp(),
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.CREATE, path);
  }
}

export async function remoteLogSearchQuery(
  uid: string,
  entry: SearchHistoryEntry,
): Promise<void> {
  const eid = sanitizeFirestoreId(entry.id);
  const path = `users/${uid}/search_history/${eid}`;
  try {
    await setDoc(doc(db, 'users', uid, 'search_history', eid), {
      userId: uid,
      query: entry.query.slice(0, 200),
      searchedAt: serverTimestamp(),
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.CREATE, path);
  }
}

export async function remoteUpsertListeningDay(
  uid: string,
  day: ListeningDay,
): Promise<void> {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(day.dateKey)) return;
  const path = `users/${uid}/listening_days/${day.dateKey}`;
  try {
    const ref = doc(db, 'users', uid, 'listening_days', day.dateKey);
    await setDoc(
      ref,
      {
        userId: uid,
        dateKey: day.dateKey,
        listeningMs: Math.max(0, Math.min(86400000, Math.round(day.listeningMs))),
        tracksPlayed: Math.max(0, Math.min(10000, Math.round(day.tracksPlayed))),
        updatedAt: serverTimestamp(),
      },
      { merge: true },
    );
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, path);
  }
}

export async function remoteClearListeningDays(uid: string, dateKeys: string[]): Promise<void> {
  for (const key of dateKeys) {
    if (!/^\d{4}-\d{2}-\d{2}$/.test(key)) continue;
    const path = `users/${uid}/listening_days/${key}`;
    try {
      await deleteDoc(doc(db, 'users', uid, 'listening_days', key));
    } catch (err) {
      handleFirestoreError(err, OperationType.DELETE, path);
    }
  }
}

// Re-export missing types cleanly for consumers
export type { Track };
