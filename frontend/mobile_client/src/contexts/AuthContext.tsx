import type { User as FirebaseUser } from 'firebase/auth';
import React, { createContext, ReactNode, useContext, useState } from 'react';
import { useAccountDeletion } from '../hooks/auth/session/useAccountDeletion';
import { useFirebaseSessionListener } from '../hooks/auth/session/useFirebaseSessionListener';
import { useMissingProfileRetry } from '../hooks/auth/session/useMissingProfileRetry';
import { useSignInMethods } from '../hooks/auth/session/useSignInMethods';
import { useUsernameChoice } from '../hooks/auth/session/useUsernameChoice';
import type { DeletedAccount } from '../services/auth/accountDeletion';
import type { ConfirmedIdentity } from '../services/auth/identityConfirmation';
import { getSessionStatus } from '../services/auth/sessionStatus';
import type {
  FailedSignUpUsername,
  Session,
  SignedInUser,
  SignUpData,
} from '../services/auth/types';
import { AuthService } from '../services/AuthService';

/**
 * Every method that signs in, signs up, chooses a username or sends a reset
 * email rejects with a `SignInError`. Signing in and up resolve once the profile is loaded.
 */
interface AuthContextType {
  user: SignedInUser | null;
  /** True until the first session check is done, and during every sign-in and sign-out. */
  isLoading: boolean;
  /**
   * Stays false until the person has chosen a username, see `isUsernameChoicePending`,
   * and once deleting the account has begun, see `isDeletionUnfinished`.
   */
  isAuthenticated: boolean;
  firebaseUser: FirebaseUser | null;
  // Email and password
  signInWithEmail: (email: string, password: string) => Promise<void>;
  signUpWithEmail: (signUpData: SignUpData) => Promise<void>;
  sendPasswordReset: (email: string) => Promise<void>;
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
  getLinkedProviders: () => string[];
  // Session
  signOut: () => Promise<void>;
  updateUser: (userData: Partial<SignedInUser>) => void;
  // Deleting the account
  /** Signed in to an account that is partly deleted: only finishing that or signing out is left. */
  isDeletionUnfinished: boolean;
  /**
   * Deletes the account for good and signs the person out. Needs `confirmIdentity`
   * first. Rejects with an `AccountDeletionError`; then `isDeletionUnfinished` is
   * true, unless it could not even start.
   */
  deleteAccount: (confirmedIdentity: ConfirmedIdentity) => Promise<DeletedAccount>;
}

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
  const [session, setSession] = useState<Session | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const authService = AuthService.getInstance();

  const { isSigningIn, ...signInMethods } = useSignInMethods({ setSession, setIsLoading });
  const { chooseUsername } = useUsernameChoice({ session, setSession });
  const { isDeletingAccount, deleteAccount } = useAccountDeletion(setSession);
  useFirebaseSessionListener({ isSigningIn, setSession, setIsLoading });
  useMissingProfileRetry({ session, setSession, isDeletingAccount });

  const firebaseUser = session?.firebaseUser ?? null;

  const signOut = async () => {
    setIsLoading(true);

    try {
      await authService.signOut();
      setSession(null);
    } finally {
      setIsLoading(false);
    }
  };

  const updateUser = (userData: Partial<SignedInUser>) => {
    setSession((currentSession) => {
      if (!currentSession) {
        return null;
      }

      return { ...currentSession, user: { ...currentSession.user, ...userData } };
    });
  };

  const sendPasswordReset = (email: string) => authService.sendPasswordResetEmail(email);

  const getLinkedProviders = () =>
    firebaseUser?.providerData.map(({ providerId }) => providerId) ?? [];

  return (
    <AuthContext.Provider
      value={{
        user: session?.user ?? null,
        firebaseUser,
        isLoading,
        ...getSessionStatus(session),
        ...signInMethods,
        sendPasswordReset,
        failedSignUpUsername: session?.failedSignUpUsername ?? null,
        chooseUsername,
        getLinkedProviders,
        signOut,
        updateUser,
        deleteAccount,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};
