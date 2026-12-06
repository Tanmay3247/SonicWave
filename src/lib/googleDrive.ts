import { Track } from '../types/music';
import { getDriveAccessToken } from './firebase';

const AUDIO_EXTENSIONS = ['.mp3', '.m4a', '.flac', '.wav', '.ogg'] as const;

interface DriveApiFile {
  id: string;
  name: string;
  mimeType?: string;
  size?: string;
  modifiedTime?: string;
}

const driveStreamUrlCache = new Map<string, string>();
const driveBlobCache = new Map<string, Blob>();

export function isSupportedDriveAudioFile(file: DriveApiFile): boolean {
  const lower = (file.name || '').toLowerCase();
  const hasExt = AUDIO_EXTENSIONS.some((ext) => lower.endsWith(ext));
  const isAudioMime = (file.mimeType || '').startsWith('audio/');
  return hasExt || isAudioMime;
}

function parseTrackMetadataFromFilename(fileName: string): {
  title: string;
  artistName: string;
  extension: string;
} {
  const extMatch = fileName.match(/(\.[a-z0-9]+)$/i);
  const extension = extMatch ? extMatch[1].replace('.', '').toUpperCase() : 'AUDIO';
  const baseName = fileName.replace(/\.[^.]+$/, '').trim();
  const dashSplit = baseName.split(/\s+-\s+/);
  if (dashSplit.length >= 2) {
    return {
      artistName: dashSplit[0].trim() || 'Google Drive',
      title: dashSplit.slice(1).join(' - ').trim() || baseName,
      extension,
    };
  }
  return {
    artistName: 'Google Drive Library',
    title: baseName || fileName,
    extension,
  };
}

export async function listGoogleDriveAudioFiles(): Promise<Track[]> {
  const token = getDriveAccessToken();
  if (!token) {
    throw new Error('AUTH_REQUIRED');
  }

  const query = encodeURIComponent(
    "trashed = false and (mimeType contains 'audio/' or name contains '.mp3' or name contains '.m4a' or name contains '.flac' or name contains '.wav' or name contains '.ogg')",
  );
  const fields = encodeURIComponent('nextPageToken, files(id,name,mimeType,size,modifiedTime)');

  const allFiles: DriveApiFile[] = [];
  let pageToken: string | undefined = undefined;

  do {
    let url = `https://www.googleapis.com/drive/v3/files?q=${query}&fields=${fields}&pageSize=1000&orderBy=modifiedTime desc`;
    if (pageToken) {
      url += `&pageToken=${encodeURIComponent(pageToken)}`;
    }

    const response = await fetch(url, {
      headers: {
        Authorization: `Bearer ${token}`,
      },
    });

    if (response.status === 401 || response.status === 403) {
      throw new Error('AUTH_REQUIRED');
    }

    if (!response.ok) {
      throw new Error(`Google Drive returned status ${response.status}`);
    }

    const data = (await response.json()) as { files?: DriveApiFile[]; nextPageToken?: string };
    if (data.files) {
      allFiles.push(...data.files);
    }
    pageToken = data.nextPageToken;
  } while (pageToken);

  const files = allFiles.filter(isSupportedDriveAudioFile);

  return files.map((file) => {
    const parsed = parseTrackMetadataFromFilename(file.name);
    const year = file.modifiedTime ? new Date(file.modifiedTime).getFullYear() : new Date().getFullYear();
    return {
      id: `gdrive_${file.id}`,
      title: parsed.title,
      artistName: parsed.artistName,
      artistId: 'art_google_drive',
      albumTitle: `Google Drive · ${parsed.extension}`,
      albumId: 'alb_google_drive',
      durationSec: 180,
      coverUrl: '/src/assets/images/cover_deep_focus_1796486090312.jpg',
      audioUrl: '',
      source: 'drive',
      genre: parsed.extension,
      releaseYear: year,
      driveFileId: file.id,
      mimeType: file.mimeType || 'audio/mpeg',
      fileSizeBytes: file.size ? Number(file.size) : undefined,
    };
  });
}

export async function fetchDriveAudioBlob(fileId: string): Promise<Blob> {
  const cached = driveBlobCache.get(fileId);
  if (cached) return cached;

  const token = getDriveAccessToken();
  if (!token) {
    throw new Error('Sign in with Google Drive permission to stream this file.');
  }

  const res = await fetch(
    `https://www.googleapis.com/drive/v3/files/${encodeURIComponent(fileId)}?alt=media`,
    {
      headers: {
        Authorization: `Bearer ${token}`,
      },
    },
  );

  if (res.status === 401 || res.status === 403) {
    throw new Error('Google Drive session expired. Please reconnect your Drive access.');
  }

  if (!res.ok) {
    throw new Error(`Unable to stream Drive audio (${res.status})`);
  }

  const blob = await res.blob();
  driveBlobCache.set(fileId, blob);
  return blob;
}

export async function resolveGoogleDriveAudioUrl(fileId: string): Promise<string> {
  const existing = driveStreamUrlCache.get(fileId);
  if (existing) return existing;

  const blob = await fetchDriveAudioBlob(fileId);
  const url = URL.createObjectURL(blob);
  driveStreamUrlCache.set(fileId, url);
  return url;
}
