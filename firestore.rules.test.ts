/**
 * Dirty Dozen security rule verification payloads for SonicWave Firestore rules.
 * Run against the Firebase Emulator Suite (`@firebase/rules-unit-testing`) when available.
 */
export const dirtyDozenPayloads = [
  { name: 'cross_user_profile_read', path: 'users/other_user', op: 'get', expected: 'PERMISSION_DENIED' },
  { name: 'cross_user_playlist_write', path: 'users/other_user/playlists/p1', op: 'create', expected: 'PERMISSION_DENIED' },
  { name: 'unauth_liked_track_read', path: 'users/user1/liked_tracks/t1', op: 'get', expected: 'PERMISSION_DENIED' },
  { name: 'shadow_field_injection', path: 'users/user1', op: 'create', data: { userId: 'user1', displayName: 'A', isAdmin: true }, expected: 'PERMISSION_DENIED' },
  { name: 'identity_spoofing_playlist', path: 'users/attacker/playlists/p1', op: 'create', data: { userId: 'victim', name: 'X', trackIds: [] }, expected: 'PERMISSION_DENIED' },
  { name: 'oversized_bio', path: 'users/user1', op: 'update', data: { bio: 'x'.repeat(501) }, expected: 'PERMISSION_DENIED' },
  { name: 'unbounded_playlist_tracks', path: 'users/user1/playlists/p1', op: 'create', data: { trackIds: new Array(251).fill('t1') }, expected: 'PERMISSION_DENIED' },
  { name: 'negative_listening_ms', path: 'users/user1/listening_days/2026-12-05', op: 'create', data: { listeningMs: -100, tracksPlayed: 1 }, expected: 'PERMISSION_DENIED' },
  { name: 'invalid_date_key', path: 'users/user1/listening_days/invalid_key', op: 'create', expected: 'PERMISSION_DENIED' },
  { name: 'immutable_created_at_mutation', path: 'users/user1/playlists/p1', op: 'update', data: { createdAt: 999 }, expected: 'PERMISSION_DENIED' },
  { name: 'unverified_email_spoof', path: 'users/user1', op: 'create', emailVerified: false, expected: 'PERMISSION_DENIED' },
  { name: 'blanket_users_list_query', path: 'users', op: 'list', expected: 'PERMISSION_DENIED' },
];
