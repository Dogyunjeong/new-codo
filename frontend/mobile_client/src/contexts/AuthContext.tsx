/**
 * AuthContext - Authentication context provider
 *
 * Provides authentication state and methods to the app.
 * Uses ApiClientManager for centralized token management.
 */

import React, { createContext, useContext, useState, useEffect, ReactNode } from 'react';
import { onAuthStateChanged, User as FirebaseUser } from 'firebase/auth';
import { getFirebaseAuth } from '../services/firebase/firebase.init';
import { SecureStorage } from '../services/storage/SecureStorage';
import {
  AuthService,
  AuthUser,
  AuthProvider as AuthProviderType,
  AuthResponse,
} from '../services/AuthService';
import { BiometricAuthService } from '../services/auth/BiometricAuthService';
import { ApiClientManager } from '../services/api/ApiClientManager';
import { Alert } from 'react-native';

interface User extends AuthUser {
  username?: string;
  bio?: string;
}

interface AuthContextType {
  user: User | null;
  isLoading: boolean;
  isAuthenticated: boolean;
  firebaseUser: FirebaseUser | null;
  // Email/Password auth
  signInWithEmail: (email: string, password: string) => Promise<void>;
  signUpWithEmail: (email: string, password: string, displayName?: string) => Promise<void>;
  // OAuth auth
  signInWithGoogle: () => Promise<void>;
  signInWithApple: () => Promise<void>;
  // Auth management
  signOut: () => Promise<void>;
  refreshSession: () => Promise<void>;
  updateUser: (userData: Partial<User>) => void;
  // Password management
  sendPasswordReset: (email: string) => Promise<void>;
  sendEmailVerification: () => Promise<void>;
  // Biometric auth
  enableBiometric: () => Promise<boolean>;
  disableBiometric: () => Promise<void>;
  isBiometricEnabled: () => Promise<boolean>;
  authenticateWithBiometric: () => Promise<boolean>;
  // Provider management
  linkProvider: (provider: AuthProviderType) => Promise<void>;
  unlinkProvider: (provider: AuthProviderType) => Promise<void>;
  getLinkedProviders: () => string[];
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
  const [user, setUser] = useState<User | null>(null);
  const [firebaseUser, setFirebaseUser] = useState<FirebaseUser | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isAuthenticated, setIsAuthenticated] = useState(false);

  // Use refs to ensure singleton instances are created only once
  const authService = React.useRef(AuthService.getInstance()).current;
  const apiClientManager = React.useRef(ApiClientManager.getInstance()).current;

  // Initialize auth state and Firebase listener
  useEffect(() => {
    // Session restore is handled by Firebase persistence, delivered via
    // onAuthStateChanged → handleAuthStateChange (which also flips isLoading).

    // Set up auth error handler for automatic logout on token refresh failure
    apiClientManager.setAuthErrorHandler(() => {
      console.log('[AuthContext] Auth error, clearing state');
      clearAuthData();
    });

    // Set up token refresh success handler
    apiClientManager.setTokenRefreshSuccessHandler((token) => {
      console.log('[AuthContext] Token refreshed successfully');
    });

    // Listen to Firebase auth state changes
    const unsubscribe = onAuthStateChanged(getFirebaseAuth(), handleAuthStateChange);

    return () => {
      unsubscribe();
      authService.cleanup();
    };
  }, []);

  const resolveProvider = (fbUser: FirebaseUser): AuthProviderType => {
    if (fbUser.providerData.some((p) => p.providerId === 'google.com')) {
      return 'google' as AuthProviderType;
    }

    if (fbUser.providerData.some((p) => p.providerId === 'apple.com')) {
      return 'apple' as AuthProviderType;
    }

    return 'email' as AuthProviderType;
  };

  const handleAuthStateChange = async (fbUser: FirebaseUser | null) => {
    setFirebaseUser(fbUser);

    if (!fbUser) {
      console.log('[AuthContext] Firebase user signed out');
      setUser(null);
      setIsAuthenticated(false);
      setIsLoading(false);
      return;
    }

    console.log('[AuthContext] Firebase user signed in:', fbUser.email);

    try {
      // Ensure the Firestore user document exists and hydrate app state from it.
      const stored = await apiClientManager.authController.ensureUser({
        uid: fbUser.uid,
        email: fbUser.email,
        displayName: fbUser.displayName,
        photoURL: fbUser.photoURL,
        emailVerified: fbUser.emailVerified,
      });

      const appUser: User = {
        userId: fbUser.uid,
        email: fbUser.email,
        displayName: stored.displayName ?? fbUser.displayName,
        photoURL: stored.avatarUrl ?? fbUser.photoURL,
        isVerified: fbUser.emailVerified,
        provider: resolveProvider(fbUser),
        firebaseUid: fbUser.uid,
        username: stored.username,
        bio: stored.bio,
      };

      await SecureStorage.setUserData(appUser);
      setUser(appUser);
      setIsAuthenticated(true);
    } catch (error) {
      console.error('[AuthContext] Failed to hydrate user profile:', error);

      // Don't lock the user out of a valid Firebase session if the Firestore
      // profile read/write fails (offline, transient). Fall back to the
      // Firebase user; the profile doc will be ensured on the next load.
      setUser({
        userId: fbUser.uid,
        email: fbUser.email,
        displayName: fbUser.displayName,
        photoURL: fbUser.photoURL,
        isVerified: fbUser.emailVerified,
        provider: resolveProvider(fbUser),
        firebaseUid: fbUser.uid,
      });
      setIsAuthenticated(true);
    } finally {
      setIsLoading(false);
    }
  };

  const signInWithEmail = async (email: string, password: string) => {
    try {
      setIsLoading(true);

      // Check if biometric is enabled and use it
      const biometricEnabled = await BiometricAuthService.isBiometricEnabled();

      if (biometricEnabled) {
        const biometricResult = await BiometricAuthService.authenticate('Authenticate to sign in');

        if (!biometricResult.success) {
          throw new Error(biometricResult.error || 'Biometric authentication failed');
        }
      }

      // Sign in with Firebase
      const response = await authService.signInWithEmail(email, password);
      await handleAuthSuccess(response);
    } catch (error: any) {
      console.error('[AuthContext] Email sign-in error:', error);
      throw new Error(error.message || 'Failed to sign in');
    } finally {
      setIsLoading(false);
    }
  };

  const signUpWithEmail = async (email: string, password: string, displayName?: string) => {
    try {
      setIsLoading(true);

      // Sign up with Firebase
      const response = await authService.signUpWithEmail({
        email,
        password,
        displayName,
      });

      await handleAuthSuccess(response);

      // EmailAuthService.signUp already sends the verification email; just inform the user.
      Alert.alert(
        'Verify Your Email',
        'A verification email has been sent to your email address. Please verify to access all features.',
        [{ text: 'OK' }],
      );
    } catch (error: any) {
      console.error('[AuthContext] Email sign-up error:', error);
      throw new Error(error.message || 'Failed to sign up');
    } finally {
      setIsLoading(false);
    }
  };

  const signInWithGoogle = async () => {
    try {
      setIsLoading(true);

      // Sign in with Google using native module
      const response = await authService.signInWithGoogle();
      await handleAuthSuccess(response);
    } catch (error: any) {
      console.error('[AuthContext] Google sign-in error:', error);
      throw new Error(error.message || 'Failed to sign in with Google');
    } finally {
      setIsLoading(false);
    }
  };

  const signInWithApple = async () => {
    try {
      setIsLoading(true);
      const response = await authService.signInWithApple();
      await handleAuthSuccess(response);
    } catch (error: any) {
      console.error('[AuthContext] Apple sign-in error:', error);
      throw new Error(error.message || 'Failed to sign in with Apple');
    } finally {
      setIsLoading(false);
    }
  };

  const signOut = async () => {
    try {
      console.log('[AuthContext] Starting sign out process...');
      setIsLoading(true);

      // Clear Firebase auth and tokens
      await authService.signOut();

      // Clear local auth data
      await clearAuthData();

      console.log('[AuthContext] Sign out complete');
    } catch (error) {
      console.error('[AuthContext] Sign-out error:', error);
      // Even if there's an error, try to clear local state
      await clearAuthData();
    } finally {
      setIsLoading(false);
    }
  };

  // User + isAuthenticated are set by the onAuthStateChanged listener, which
  // hydrates from Firestore (the single source of truth). The explicit
  // sign-in flows only need to persist the Firebase token here; the listener
  // fires on sign-in and handles the rest — avoiding a double-write/flicker.
  const handleAuthSuccess = async (response: AuthResponse) => {
    await SecureStorage.setAuthToken(response.token);

    if (response.refreshToken) {
      await SecureStorage.setRefreshToken(response.refreshToken);
    }
  };

  const clearAuthData = async () => {
    console.log('[AuthContext] Clearing auth data...');
    apiClientManager.clearAccessToken();
    await SecureStorage.clearAll();
    setUser(null);
    setIsAuthenticated(false);
    setFirebaseUser(null);
    console.log('[AuthContext] Auth data cleared');
  };

  const refreshSession = async () => {
    try {
      const response = await authService.refreshToken();
      await handleAuthSuccess(response);
    } catch (error) {
      console.error('[AuthContext] Session refresh error:', error);
      await clearAuthData();
      throw error;
    }
  };

  const updateUser = (userData: Partial<User>) => {
    if (user) {
      const updatedUser = { ...user, ...userData };
      setUser(updatedUser);
      SecureStorage.setUserData(updatedUser);
    }
  };

  const sendPasswordReset = async (email: string) => {
    await authService.sendPasswordResetEmail(email);
  };

  const sendEmailVerification = async () => {
    await authService.sendEmailVerification();
  };

  const enableBiometric = async (): Promise<boolean> => {
    const result = await BiometricAuthService.enableBiometric();
    return result.success;
  };

  const disableBiometric = async () => {
    await BiometricAuthService.disableBiometric();
  };

  const isBiometricEnabled = async (): Promise<boolean> => {
    return await BiometricAuthService.isBiometricEnabled();
  };

  const authenticateWithBiometric = async (): Promise<boolean> => {
    const result = await BiometricAuthService.authenticate();
    return result.success;
  };

  const linkProvider = async (provider: AuthProviderType) => {
    await authService.linkProvider(provider);
  };

  const unlinkProvider = async (provider: AuthProviderType) => {
    await authService.unlinkProvider(provider);
  };

  const getLinkedProviders = (): string[] => {
    if (!firebaseUser) {
      return [];
    }

    return firebaseUser.providerData.map((p) => p.providerId);
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        isLoading,
        isAuthenticated,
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
