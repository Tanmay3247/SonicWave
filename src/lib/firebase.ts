import { initializeApp } from 'firebase/app';
import {
  getAuth,
  getRedirectResult,
  GoogleAuthProvider,
  onAuthStateChanged,
  signInWithPopup,
  signInWithRedirect,
  signOut,
  User,
} from 'firebase/auth';
import { doc, getDocFromServer, getFirestore } from 'firebase/firestore';
import firebaseConfig from '../../firebase-applet-config.json';

export const DRIVE_SCOPES = ['https://www.googleapis.com/auth/drive.readonly'] as const;

const NAMED_FIRESTORE_DB_ID =
  (firebaseConfig as { firestoreDatabaseId?: string }).firestoreDatabaseId ||
  'ai-studio-android-sonicwav-3156020e-9a7f-4928-b69a-e887cf957f26';

const app = initializeApp(firebaseConfig);
export const db = getFirestore(app, NAMED_FIRESTORE_DB_ID);
export const auth = getAuth(app);

const provider = new GoogleAuthProvider();
for (const scope of DRIVE_SCOPES) {
  provider.addScope(scope);
}
provider.setCustomParameters({ prompt: 'select_account' });

// Strictly in-memory OAuth access token cache (never persisted to localStorage/sessionStorage)
let cachedDriveAccessToken: string | null = null;
let isSigningIn = false;

const redirectResultPromise = getRedirectResult(auth)
  .then((result) => {
    if (!result) return null;
    const credential = GoogleAuthProvider.credentialFromResult(result);
    if (credential?.accessToken) {
      cachedDriveAccessToken = credential.accessToken;
    }
    return {
      user: result.user,
      accessToken: cachedDriveAccessToken,
    };
  })
  .catch((err) => {
    console.warn('Redirect sign-in notice:', err);
    return null;
  });

export enum OperationType {
  CREATE = 'create',
  UPDATE = 'update',
  DELETE = 'delete',
  LIST = 'list',
  GET = 'get',
  WRITE = 'write',
}

export interface FirestoreErrorInfo {
  error: string;
  operationType: OperationType;
  path: string | null;
  authInfo: {
    userId?: string | null;
    email?: string | null;
    emailVerified?: boolean | null;
    isAnonymous?: boolean | null;
    tenantId?: string | null;
    providerInfo?: {
      providerId?: string | null;
      email?: string | null;
    }[];
  };
}

export function handleFirestoreError(
  error: unknown,
  operationType: OperationType,
  path: string | null,
): never {
  const errInfo: FirestoreErrorInfo = {
    error: error instanceof Error ? error.message : String(error),
    authInfo: {
      userId: auth.currentUser?.uid,
      email: auth.currentUser?.email,
      emailVerified: auth.currentUser?.emailVerified,
      isAnonymous: auth.currentUser?.isAnonymous,
      tenantId: auth.currentUser?.tenantId,
      providerInfo:
        auth.currentUser?.providerData?.map((p) => ({
          providerId: p.providerId,
          email: p.email,
        })) || [],
    },
    operationType,
    path,
  };
  console.error('Firestore Error: ', JSON.stringify(errInfo));
  throw new Error(JSON.stringify(errInfo));
}

async function testConnection() {
  try {
    await getDocFromServer(doc(db, 'test', 'connection'));
  } catch (error) {
    if (error instanceof Error && error.message.includes('the client is offline')) {
      console.error('Please check your Firebase configuration.');
    }
  }
}
void testConnection();

export function subscribeAuth(
  onUserChange: (user: User | null, driveToken: string | null) => void,
) {
  let active = true;

  void redirectResultPromise.then((res) => {
    if (!active || !res?.user) return;
    onUserChange(res.user, res.accessToken);
  });

  const unsub = onAuthStateChanged(auth, (user) => {
    if (!user) {
      cachedDriveAccessToken = null;
      onUserChange(null, null);
      return;
    }
    if (!isSigningIn && !cachedDriveAccessToken) {
      onUserChange(user, null);
    } else {
      onUserChange(user, cachedDriveAccessToken);
    }
  });

  return () => {
    active = false;
    unsub();
  };
}

export async function signInWithGoogleAndDrive(): Promise<{
  user: User | null;
  accessToken: string | null;
  redirected?: boolean;
}> {
  isSigningIn = true;
  try {
    const result = await signInWithPopup(auth, provider);
    const credential = GoogleAuthProvider.credentialFromResult(result);
    cachedDriveAccessToken = credential?.accessToken ?? null;
    return {
      user: result.user,
      accessToken: cachedDriveAccessToken,
    };
  } catch (error: unknown) {
    const code = (error as { code?: string })?.code;
    if (
      code === 'auth/popup-blocked' ||
      code === 'auth/operation-not-supported-in-this-environment'
    ) {
      const isInIframe = typeof window !== 'undefined' && window.self !== window.top;
      if (!isInIframe) {
        await signInWithRedirect(auth, provider);
        return { user: null, accessToken: null, redirected: true };
      }
      throw new Error(
        'Sign-in popup was blocked by your browser. Please allow popups for this site and try again.',
      );
    }
    if (code === 'auth/unauthorized-domain') {
      throw new Error(
        `Domain "${window.location.hostname}" is not authorized in Firebase Auth. Add it in Firebase Console > Authentication > Settings > Authorized domains.`,
      );
    }
    throw error;
  } finally {
    isSigningIn = false;
  }
}

export function getDriveAccessToken(): string | null {
  return cachedDriveAccessToken;
}

export function clearDriveAccessToken(): void {
  cachedDriveAccessToken = null;
}

export async function signOutSonicWave(): Promise<void> {
  cachedDriveAccessToken = null;
  await signOut(auth);
}
