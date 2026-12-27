import React, { createContext, ReactNode, useContext, useEffect, useRef, useState } from 'react';
import { onAuthStateChanged, User as FirebaseUser } from 'firebase/auth';
import { useTranslation } from 'react-i18next';
import { BiometricAuthService } from '../services/auth/BiometricAuthService';
import { SignInError } from '../services/auth/SignInError';
import {
  AuthProvider as AuthProviderType,
  FailedSignUpUsername,
  SignedInUser,
  SignUpData,
} from '../services/auth/types';
import {
  applySignUpUsername,
  assertUsernameAvailable,
  saveChosenUsername,
  withChosenUsername,
} from '../services/auth/usernameChoice';
import { AuthService, isCurrentAccount, Session } from '../services/AuthService';
import { getFirebaseAuth } from '../services/firebase/firebase.init';

/**
 * Every method that signs in, signs up, chooses a username or sends a reset
 * email rejects with a `SignInError`. Signing in and up resolve once the profile is loaded.
 */
interface AuthContextType {
  user: SignedInUser | null;
  /** True until the first session check is done, and during every sign-in and sign-out. */
  isLoading: boolean;
  /** Stays false until the person has chosen a username, see `isUsernameChoicePending`. */
  isAuthenticated: boolean;
  firebaseUser: FirebaseUser | null;
  // Email and password
  signInWithEmail: (email: string, password: string) => Promise<void>;
  signUpWithEmail: (signUpData: SignUpData) => Promise<void>;
  // Username
  /** Signed in, but `user.username` is still only our suggestion. */
  isUsernameChoicePending: boolean;
  /** The username typed at sign-up, when it could not be saved after the account was made. */
  failedSignUpUsername: FailedSignUpUsername | null;
  /** Saves the username and then lets the person into the app. */
  chooseUsername: (typedUsername: string) => Promise<void>;
  // Google and Apple
  signInWithGoogle: () => Promise<void>;
  signInWithApple: () => Promise<void>;
  // Session
  signOut: () => Promise<void>;
  refreshSession: () => Promise<void>;
  updateUser: (userData: Partial<SignedInUser>) => void;
  // Emails
  sendPasswordReset: (email: string) => Promise<void>;
  sendEmailVerification: () => Promise<void>;
  // Biometrics
  enableBiometric: () => Promise<boolean>;
  disableBiometric: () => Promise<void>;
  isBiometricEnabled: () => Promise<boolean>;
  authenticateWithBiometric: () => Promise<boolean>;
  // Linked providers
  linkProvider: (provider: AuthProviderType) => Promise<void>;
  unlinkProvider: (provider: AuthProviderType) => Promise<void>;
  getLinkedProviders: () => string[];
}

/** Firebase reports no reconnect, so a session without its profile asks again after this time. */
const PROFILE_RETRY_DELAY_MS = 10_000;

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export const useAuth = () => {
  const context = useContext(AuthContext);

  if (!context) {
    throw new Error('useAuth must be used within AuthProvider');
  }

  return context;
};

interface AuthProviderProps {
  children: ReactNode;
}

export const AuthProvider: React.FC<AuthProviderProps> = ({ children }) => {
  const { t } = useTranslation();
  const [session, setSession] = useState<Session | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const runningSignInCountRef = useRef(0);
  const authService = AuthService.getInstance();

  const user = session?.user ?? null;
  const firebaseUser = session?.firebaseUser ?? null;
  const isAuthenticated = session?.isUsernameChosen ?? false;
  const isUsernameChoicePending = session !== null && !isAuthenticated;
  const failedSignUpUsername = session?.failedSignUpUsername ?? null;

  useEffect(() => {
    const handleSignedOut = () => {
      setSession(null);

      if (runningSignInCountRef.current === 0) {
        setIsLoading(false);
      }
    };

    const handleSessionFound = async (foundFirebaseUser: FirebaseUser) => {
      const restoredSession = await AuthService.getInstance().restoreSession(foundFirebaseUser);

      // Signed out meanwhile: Firebase reports that in a call of its own.
      if (!restoredSession) {
        return;
      }

      const sessionWithUsername = await applySignUpUsername(restoredSession);

      if (!isCurrentAccount(foundFirebaseUser)) {
        return;
      }

      setSession(sessionWithUsername);
      setIsLoading(false);
    };

    return onAuthStateChanged(getFirebaseAuth(), (changedFirebaseUser) => {
      if (!changedFirebaseUser) {
        handleSignedOut();
        return;
      }

      // Firebase also reports accounts that runSignIn is signing in. Loading the
      // profile here too would create it before the name is known.
      if (runningSignInCountRef.current > 0) {
        return;
      }

      handleSessionFound(changedFirebaseUser);
    });
  }, []);

  // A failed try sets a new session object, which starts the next wait.
  useEffect(() => {
    if (!session || session.isProfileLoaded) {
      return;
    }

    const loadMissingProfile = async () => {
      const loadedSession = await AuthService.getInstance()
        .loadSession(session.firebaseUser)
        .catch(() => session);

      setSession((currentSession) => {
        // Changed or signed out meanwhile.
        if (currentSession !== session) {
          return currentSession;
        }

        return { ...loadedSession, failedSignUpUsername: session.failedSignUpUsername };
      });
    };

    const retryTimer = setTimeout(loadMissingProfile, PROFILE_RETRY_DELAY_MS);

    return () => clearTimeout(retryTimer);
  }, [session]);

  const runSignIn = async (signIn: () => Promise<Session>) => {
    runningSignInCountRef.current += 1;
    setIsLoading(true);

    try {
      const newSession = await applySignUpUsername(await signIn());

      if (!isCurrentAccount(newSession.firebaseUser)) {
        throw new SignInError('cancelled');
      }

      setSession(newSession);
    } finally {
      runningSignInCountRef.current -= 1;
      setIsLoading(false);
    }
  };

  const signInWithEmail = (email: string, password: string) =>
    runSignIn(() => authService.signInWithEmail(email, password));

  const signUpWithEmail = (signUpData: SignUpData) =>
    runSignIn(async () => {
      await assertUsernameAvailable(signUpData.username);

      return authService.signUpWithEmail(signUpData);
    });

  const chooseUsername = async (typedUsername: string) => {
    if (!session) {
      throw new SignInError('unknown');
    }

    if (!session.isProfileLoaded) {
      const loadedSession = await authService.loadSession(session.firebaseUser);
      setSession(loadedSession);

      // The profile already had a username, only this device did not know it.
      if (loadedSession.isUsernameChosen) {
        return;
      }
    }

    const username = await saveChosenUsername(session.firebaseUser.uid, typedUsername);

    setSession((currentSession) => {
      if (!currentSession) {
        return null;
      }

      return withChosenUsername(currentSession, username);
    });
  };

  const signInWithGoogle = () => runSignIn(() => authService.signInWithGoogle());

  const signInWithApple = () => runSignIn(() => authService.signInWithApple());

  const signOut = async () => {
    setIsLoading(true);

    try {
      await authService.signOut();
      setSession(null);
    } finally {
      setIsLoading(false);
    }
  };

  const refreshSession = () => authService.refreshSession();

  const updateUser = (userData: Partial<SignedInUser>) => {
    setSession((currentSession) => {
      if (!currentSession) {
        return null;
      }

      return { ...currentSession, user: { ...currentSession.user, ...userData } };
    });
  };

  const sendPasswordReset = (email: string) => authService.sendPasswordResetEmail(email);

  const sendEmailVerification = () => authService.sendEmailVerification();

  const enableBiometric = async () => (await BiometricAuthService.enableBiometric()).success;

  const disableBiometric = () => BiometricAuthService.disableBiometric();

  const isBiometricEnabled = () => BiometricAuthService.isBiometricEnabled();

  const authenticateWithBiometric = async () =>
    (await BiometricAuthService.authenticate(t('auth.biometricPrompts.access'))).success;

  const linkProvider = (provider: AuthProviderType) => authService.linkProvider(provider);

  const unlinkProvider = (provider: AuthProviderType) => authService.unlinkProvider(provider);

  const getLinkedProviders = () =>
    firebaseUser?.providerData.map(({ providerId }) => providerId) ?? [];

  return (
    <AuthContext.Provider
      value={{
        user,
        isLoading,
        isAuthenticated,
        isUsernameChoicePending,
        failedSignUpUsername,
        chooseUsername,
        firebaseUser,
        signInWithEmail,
        signUpWithEmail,
        signInWithGoogle,
        signInWithApple,
        signOut,
        refreshSession,
        updateUser,
        sendPasswordReset,
        sendEmailVerification,
        enableBiometric,
        disableBiometric,
        isBiometricEnabled,
        authenticateWithBiometric,
        linkProvider,
        unlinkProvider,
        getLinkedProviders,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};
