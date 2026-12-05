# SonicWave Firestore Security Specification

## 1. Data Invariants
1. Every document under `/users/{userId}` and its 7 subcollections belongs exclusively to `userId == request.auth.uid`.
2. PII (`email`, `displayName`, `photoUrl`) resides on `/users/{userId}` and is readable/writable ONLY by `request.auth.uid == userId`.
3. `userId` and `createdAt` fields are immutable after creation.
4. `trackIds` in playlists is bounded (`<= 250` items) and string-typed.
5. `listeningMs` and `tracksPlayed` are non-negative numbers.
6. Document IDs match `^[a-zA-Z0-9_\-]+$` (and `dateKey` matches `^\d{4}-\d{2}-\d{2}$`).

## 2. Dirty Dozen Attack Payloads
1. Cross-user read on `/users/{otherUid}` -> `PERMISSION_DENIED`
2. Cross-user write on `/users/{otherUid}/playlists/p1` -> `PERMISSION_DENIED`
3. Unauthenticated read on `/users/{uid}/liked_tracks/t1` -> `PERMISSION_DENIED`
4. Shadow field injection (`isAdmin: true`) on `/users/{uid}` -> `PERMISSION_DENIED`
5. Identity spoofing (`userId: "victim"`) inside `/users/{attacker}/playlists/p1` -> `PERMISSION_DENIED`
6. Oversized bio (`bio.length > 500`) -> `PERMISSION_DENIED`
7. Unbounded playlist `trackIds` (`> 250` elements) -> `PERMISSION_DENIED`
8. Non-numeric or negative `listeningMs: -100` -> `PERMISSION_DENIED`
9. Invalid `dateKey` path (`2026-13-99` or junk ID > 128 chars) -> `PERMISSION_DENIED`
10. Mutating immutable `createdAt` on playlist update -> `PERMISSION_DENIED`
11. Unverified email spoof write (`email_verified: false`) -> `PERMISSION_DENIED`
12. Blanket collection list query without owner binding -> `PERMISSION_DENIED`
