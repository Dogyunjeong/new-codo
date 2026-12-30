interface FirebaseConfig {
  apiKey: string;
  authDomain: string;
  projectId: string;
  storageBucket: string;
  messagingSenderId: string;
  appId: string;
  measurementId?: string;
}

interface OAuthConfig {
  googleWebClientId: string;
  googleIosClientId: string;
}

interface FeatureFlags {
  enableGoogleLogin: boolean;
  enableAppleLogin: boolean;
  enableBiometricAuth: boolean;
}

// Expo puts the EXPO_PUBLIC_* values into the bundle when it is built. It only
// finds them when the full name is written out: process.env.EXPO_PUBLIC_...

/** True when the app talks to the local Firebase emulators and never to a real project. */
export const isUsingFirebaseEmulators = (): boolean =>
  process.env.EXPO_PUBLIC_USE_FIREBASE_EMULATORS === 'true';

/**
 * Firebase treats a project id that starts with "demo-" as offline only, so
 * these dummy values can never reach a live project.
 */
const EMULATOR_FIREBASE_CONFIG: FirebaseConfig = {
  apiKey: 'demo-api-key',
  authDomain: 'demo-ziririt.firebaseapp.com',
  projectId: 'demo-ziririt',
  storageBucket: 'demo-ziririt.appspot.com',
  messagingSenderId: '000000000000',
  appId: '1:000000000000:web:0000000000000000000000',
};

export const getFirebaseConfig = (): FirebaseConfig => {
  if (isUsingFirebaseEmulators()) {
    return EMULATOR_FIREBASE_CONFIG;
  }

  return {
    apiKey: process.env.EXPO_PUBLIC_FIREBASE_API_KEY || '',
    authDomain: process.env.EXPO_PUBLIC_FIREBASE_AUTH_DOMAIN || '',
    projectId: process.env.EXPO_PUBLIC_FIREBASE_PROJECT_ID || '',
    storageBucket: process.env.EXPO_PUBLIC_FIREBASE_STORAGE_BUCKET || '',
    messagingSenderId: process.env.EXPO_PUBLIC_FIREBASE_MESSAGING_SENDER_ID || '',
    appId: process.env.EXPO_PUBLIC_FIREBASE_APP_ID || '',
    measurementId: process.env.EXPO_PUBLIC_FIREBASE_MEASUREMENT_ID || undefined,
  };
};

/** The client ids Google sign-in needs on phones. */
export const getOAuthConfig = (): OAuthConfig => ({
  googleWebClientId: process.env.EXPO_PUBLIC_GOOGLE_WEB_CLIENT_ID || '',
  googleIosClientId: process.env.EXPO_PUBLIC_GOOGLE_IOS_CLIENT_ID || '',
});

export const getFeatureFlags = (): FeatureFlags => ({
  enableGoogleLogin: process.env.EXPO_PUBLIC_ENABLE_GOOGLE_LOGIN === 'true',
  enableAppleLogin: process.env.EXPO_PUBLIC_ENABLE_APPLE_LOGIN === 'true',
  enableBiometricAuth: process.env.EXPO_PUBLIC_ENABLE_BIOMETRIC_AUTH === 'true',
});

/** Tells a developer at start-up that the .env file is incomplete. */
const warnAboutMissingFirebaseConfig = (): void => {
  const { apiKey, authDomain, projectId } = getFirebaseConfig();
  const missingFields = [apiKey, authDomain, projectId].filter((field) => !field);

  if (missingFields.length === 0) {
    return;
  }

  console.error('Missing required configuration fields:', missingFields);
  console.warn('App configuration validation failed. Some features may not work correctly.');
};

if (__DEV__) {
  warnAboutMissingFirebaseConfig();
}
