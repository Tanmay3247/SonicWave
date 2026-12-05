export type TrackSource = 'catalog' | 'itunes' | 'drive' | 'podcast';

export type AudioQuality = 'standard' | 'high' | 'lossless';

export type RepeatMode = 'off' | 'all' | 'one';

export type NavSection =
  | 'home'
  | 'search'
  | 'explore'
  | 'library'
  | 'playlists'
  | 'liked'
  | 'recent'
  | 'albums'
  | 'artists'
  | 'podcasts'
  | 'drive'
  | 'stats'
  | 'settings';

export interface Track {
  id: string;
  title: string;
  artistName: string;
  artistId: string;
  albumTitle: string;
  albumId: string;
  durationSec: number;
  coverUrl: string;
  coverAccent?: string;
  audioUrl: string;
  source: TrackSource;
  genre: string;
  releaseYear: number;
  driveFileId?: string;
  mimeType?: string;
  fileSizeBytes?: number;
  podcastShow?: string;
  description?: string;
  synthSeed?: number;
  bpm?: number;
}

export interface Playlist {
  id: string;
  userId: string;
  name: string;
  description: string;
  coverKey: string;
  trackIds: string[];
  createdAt: number;
  updatedAt: number;
  isCurated?: boolean;
  subtitle?: string;
}

export interface Album {
  id: string;
  title: string;
  artistName: string;
  artistId: string;
  coverUrl: string;
  releaseYear: number;
  genre: string;
  trackIds: string[];
}

export interface Artist {
  id: string;
  name: string;
  genre: string;
  monthlyListeners: string;
  imageUrl: string;
  bio: string;
  accentColor: string;
}

export interface GenreTile {
  id: string;
  name: string;
  subtitle: string;
  gradient: string;
  accentHex: string;
}

export interface UserProfile {
  userId: string;
  displayName: string;
  email: string;
  photoUrl: string;
  bio: string;
  audioQuality: AudioQuality;
  autoplayEnabled: boolean;
  crossfadeSeconds: number;
  createdAt: number;
  updatedAt: number;
}

export interface RecentlyPlayedEntry {
  id: string;
  userId: string;
  trackId: string;
  title: string;
  artistName: string;
  playedAt: number;
}

export interface SearchHistoryEntry {
  id: string;
  userId: string;
  query: string;
  searchedAt: number;
}

export interface ListeningDay {
  userId: string;
  dateKey: string; // yyyy-MM-dd
  listeningMs: number;
  tracksPlayed: number;
  updatedAt: number;
}

export interface SavedAlbumRecord {
  userId: string;
  albumId: string;
  title: string;
  artistName: string;
  createdAt: number;
}

export interface FollowedArtistRecord {
  userId: string;
  artistId: string;
  name: string;
  createdAt: number;
}

export interface OfflineAudioEntry {
  trackId: string;
  title: string;
  artistName: string;
  mimeType: string;
  sizeBytes: number;
  savedAt: number;
}

export interface GuestLibraryState {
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
}
