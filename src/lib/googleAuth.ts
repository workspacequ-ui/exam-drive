import { initializeApp, getApps, getApp } from 'firebase/app';
import {
  getAuth,
  signInWithPopup,
  GoogleAuthProvider,
  onAuthStateChanged,
  User as FirebaseUser,
  signOut,
} from 'firebase/auth';
import firebaseConfig from '../../firebase-applet-config.json';

// Initialize Firebase App instance safely (singleton)
const app = getApps().length === 0 ? initializeApp(firebaseConfig) : getApp();
export const auth = getAuth(app);

// Configure Google OAuth Provider with Google Sheets & Drive Scopes
export const provider = new GoogleAuthProvider();

export const WORKSPACE_SCOPES = [
  'https://www.googleapis.com/auth/drive',
  'https://www.googleapis.com/auth/drive.file',
  'https://www.googleapis.com/auth/drive.readonly',
  'https://www.googleapis.com/auth/spreadsheets',
  'https://www.googleapis.com/auth/spreadsheets.readonly',
];

WORKSPACE_SCOPES.forEach((scope) => {
  provider.addScope(scope);
});

// Flag to indicate if we are in the middle of a sign-in flow
let isSigningIn = false;
// In-memory access token cache (NOT persisted to localStorage/sessionStorage as required)
let cachedAccessToken: string | null = null;
let currentGoogleUser: FirebaseUser | null = null;

export interface GoogleAuthState {
  isConnected: boolean;
  googleUser: FirebaseUser | null;
  email: string | null;
  displayName: string | null;
  photoURL: string | null;
}

const listeners = new Set<(state: GoogleAuthState) => void>();

const notifyListeners = () => {
  const state: GoogleAuthState = {
    isConnected: !!cachedAccessToken && !!currentGoogleUser,
    googleUser: currentGoogleUser,
    email: currentGoogleUser?.email || null,
    displayName: currentGoogleUser?.displayName || null,
    photoURL: currentGoogleUser?.photoURL || null,
  };
  listeners.forEach((listener) => {
    try {
      listener(state);
    } catch (e) {
      console.error('Error notifying Google auth listener:', e);
    }
  });
};

export const subscribeGoogleAuth = (listener: (state: GoogleAuthState) => void) => {
  listeners.add(listener);
  // Emit current state immediately
  listener({
    isConnected: !!cachedAccessToken && !!currentGoogleUser,
    googleUser: currentGoogleUser,
    email: currentGoogleUser?.email || null,
    displayName: currentGoogleUser?.displayName || null,
    photoURL: currentGoogleUser?.photoURL || null,
  });
  return () => {
    listeners.delete(listener);
  };
};

/**
 * Initialize Auth state listener.
 */
export const initGoogleAuth = (
  onAuthSuccess?: (user: FirebaseUser, token: string) => void,
  onAuthFailure?: () => void
) => {
  return onAuthStateChanged(auth, async (user: FirebaseUser | null) => {
    currentGoogleUser = user;
    if (user) {
      if (cachedAccessToken) {
        if (onAuthSuccess) onAuthSuccess(user, cachedAccessToken);
      } else if (!isSigningIn) {
        // User is logged in to Firebase but token is not in memory;
        // OAuth token must be refreshed on interaction or prompt
        if (onAuthFailure) onAuthFailure();
      }
    } else {
      cachedAccessToken = null;
      if (onAuthFailure) onAuthFailure();
    }
    notifyListeners();
  });
};

/**
 * Trigger popup sign in for Google Workspace (Sheets & Drive)
 */
export const googleSignIn = async (): Promise<{ user: FirebaseUser; accessToken: string }> => {
  try {
    isSigningIn = true;
    provider.setCustomParameters({
      prompt: 'consent',
      access_type: 'offline',
    });

    const result = await signInWithPopup(auth, provider);
    const credential = GoogleAuthProvider.credentialFromResult(result);

    if (!credential?.accessToken) {
      throw new Error('Gagal mendapatkan access token Google Workspace. Pastikan Anda mengizinkan akses.');
    }

    cachedAccessToken = credential.accessToken;
    currentGoogleUser = result.user;
    notifyListeners();

    return { user: result.user, accessToken: cachedAccessToken };
  } catch (error: any) {
    console.error('Google Sign in error:', error);
    throw error;
  } finally {
    isSigningIn = false;
  }
};

/**
 * Get the in-memory access token
 */
export const getAccessToken = async (): Promise<string | null> => {
  return cachedAccessToken;
};

/**
 * Disconnect / Logout from Google Workspace
 */
export const logoutGoogle = async () => {
  await signOut(auth);
  cachedAccessToken = null;
  currentGoogleUser = null;
  notifyListeners();
};

/**
 * Check if Google Sheets / Drive is currently connected with valid in-memory token
 */
export const isGoogleConnected = (): boolean => {
  return !!cachedAccessToken && !!currentGoogleUser;
};

export const getGoogleUser = (): FirebaseUser | null => {
  return currentGoogleUser;
};
