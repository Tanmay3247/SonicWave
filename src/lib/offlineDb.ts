import { GuestLibraryState, OfflineAudioEntry, Track } from '../types/music';

const DB_NAME = 'sonicwave_offline_db';
const DB_VERSION = 1;

const STORE_KV = 'kv_store';
const STORE_TRACKS = 'track_cache';
const STORE_AUDIO = 'offline_audio';

const GUEST_KEY = 'sonicwave_guest_state_v1';

function openDb(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const req = indexedDB.open(DB_NAME, DB_VERSION);
    req.onupgradeneeded = () => {
      const db = req.result;
      if (!db.objectStoreNames.contains(STORE_KV)) {
        db.createObjectStore(STORE_KV);
      }
      if (!db.objectStoreNames.contains(STORE_TRACKS)) {
        db.createObjectStore(STORE_TRACKS, { keyPath: 'id' });
      }
      if (!db.objectStoreNames.contains(STORE_AUDIO)) {
        db.createObjectStore(STORE_AUDIO, { keyPath: 'trackId' });
      }
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
}

export function createDefaultGuestState(): GuestLibraryState {
  const now = Date.now();
  return {
    profile: {
      userId: 'guest_local',
      displayName: 'Guest Listener',
      email: '',
      photoUrl: '',
      bio: 'Listening locally in Guest Mode. Sign in with Google anytime to sync with SonicWave Android.',
      audioQuality: 'high',
      autoplayEnabled: true,
      crossfadeSeconds: 2,
      createdAt: now,
      updatedAt: now,
    },
    playlists: [],
    likedTrackIds: ['cat_midnight_echoes', 'cat_rain_basalt'],
    savedAlbumIds: ['alb_midnight_echoes'],
    followedArtistIds: ['art_kael_vance'],
    recentlyPlayed: [],
    searchHistory: [],
    listeningDays: {},
    genreMs: {},
    artistMs: {},
  };
}

export async function loadGuestState(): Promise<GuestLibraryState> {
  try {
    const db = await openDb();
    return await new Promise((resolve) => {
      const tx = db.transaction(STORE_KV, 'readonly');
      const req = tx.objectStore(STORE_KV).get(GUEST_KEY);
      req.onsuccess = () => {
        if (req.result) {
          resolve(req.result as GuestLibraryState);
        } else {
          resolve(createDefaultGuestState());
        }
      };
      req.onerror = () => resolve(createDefaultGuestState());
    });
  } catch {
    try {
      const raw = localStorage.getItem(GUEST_KEY);
      if (raw) return JSON.parse(raw) as GuestLibraryState;
    } catch {
      // ignore storage errors
    }
    return createDefaultGuestState();
  }
}

export async function saveGuestState(state: GuestLibraryState): Promise<void> {
  try {
    const db = await openDb();
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(STORE_KV, 'readwrite');
      tx.objectStore(STORE_KV).put(state, GUEST_KEY);
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error);
    });
  } catch {
    try {
      localStorage.setItem(GUEST_KEY, JSON.stringify(state));
    } catch {
      // ignore quota errors
    }
  }
}

export async function cacheTracksMetadata(tracks: Track[]): Promise<void> {
  if (tracks.length === 0) return;
  try {
    const db = await openDb();
    await new Promise<void>((resolve) => {
      const tx = db.transaction(STORE_TRACKS, 'readwrite');
      const store = tx.objectStore(STORE_TRACKS);
      for (const t of tracks) {
        // Avoid storing ephemeral blob URLs directly
        const safeTrack: Track = {
          ...t,
          audioUrl: t.audioUrl.startsWith('blob:') ? '' : t.audioUrl,
        };
        store.put(safeTrack);
      }
      tx.oncomplete = () => resolve();
      tx.onerror = () => resolve();
    });
  } catch {
    // ignore
  }
}

export async function loadCachedTracksMap(): Promise<Record<string, Track>> {
  try {
    const db = await openDb();
    return await new Promise((resolve) => {
      const tx = db.transaction(STORE_TRACKS, 'readonly');
      const req = tx.objectStore(STORE_TRACKS).getAll();
      req.onsuccess = () => {
        const map: Record<string, Track> = {};
        for (const item of (req.result || []) as Track[]) {
          map[item.id] = item;
        }
        resolve(map);
      };
      req.onerror = () => resolve({});
    });
  } catch {
    return {};
  }
}

interface StoredAudioRecord extends OfflineAudioEntry {
  blob: Blob;
}

export async function saveOfflineAudioBlob(
  track: Track,
  blob: Blob,
): Promise<OfflineAudioEntry> {
  const entry: StoredAudioRecord = {
    trackId: track.id,
    title: track.title,
    artistName: track.artistName,
    mimeType: blob.type || 'audio/mpeg',
    sizeBytes: blob.size,
    savedAt: Date.now(),
    blob,
  };
  const db = await openDb();
  await new Promise<void>((resolve, reject) => {
    const tx = db.transaction(STORE_AUDIO, 'readwrite');
    tx.objectStore(STORE_AUDIO).put(entry);
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error);
  });
  return {
    trackId: entry.trackId,
    title: entry.title,
    artistName: entry.artistName,
    mimeType: entry.mimeType,
    sizeBytes: entry.sizeBytes,
    savedAt: entry.savedAt,
  };
}

export async function getOfflineAudioBlob(trackId: string): Promise<Blob | null> {
  try {
    const db = await openDb();
    return await new Promise((resolve) => {
      const tx = db.transaction(STORE_AUDIO, 'readonly');
      const req = tx.objectStore(STORE_AUDIO).get(trackId);
      req.onsuccess = () => {
        const rec = req.result as StoredAudioRecord | undefined;
        resolve(rec?.blob ?? null);
      };
      req.onerror = () => resolve(null);
    });
  } catch {
    return null;
  }
}

export async function listOfflineAudioEntries(): Promise<OfflineAudioEntry[]> {
  try {
    const db = await openDb();
    return await new Promise((resolve) => {
      const tx = db.transaction(STORE_AUDIO, 'readonly');
      const req = tx.objectStore(STORE_AUDIO).getAll();
      req.onsuccess = () => {
        const list = ((req.result || []) as StoredAudioRecord[]).map(
          ({ trackId, title, artistName, mimeType, sizeBytes, savedAt }) => ({
            trackId,
            title,
            artistName,
            mimeType,
            sizeBytes,
            savedAt,
          }),
        );
        resolve(list);
      };
      req.onerror = () => resolve([]);
    });
  } catch {
    return [];
  }
}

export async function removeOfflineAudio(trackId: string): Promise<void> {
  try {
    const db = await openDb();
    await new Promise<void>((resolve) => {
      const tx = db.transaction(STORE_AUDIO, 'readwrite');
      tx.objectStore(STORE_AUDIO).delete(trackId);
      tx.oncomplete = () => resolve();
      tx.onerror = () => resolve();
    });
  } catch {
    // ignore
  }
}
