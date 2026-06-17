/**
 * ApiClientManager - Centralized management of data controllers.
 *
 * Standalone / serverless mode: there is NO backend. All data access goes
 * directly to Firebase Firestore via the Firestore-backed controllers, and
 * authentication is handled by Firebase Auth. The token-related methods are
 * thin shims over Firebase ID tokens, kept so AuthService / TokenManager /
 * AuthContext continue to work unchanged.
 */

import {
  FirestoreAuthController,
  FirestoreProfileController,
  FirestorePostController,
  FirestoreFeedController,
  type FirestoreContext,
} from '@base/shared-api-controllers/firestore';
import {
  getFirestoreInstance,
  getStorageInstance,
  getFirebaseAuth,
} from '../firebase/firebase.init';
import { SecureStorage } from '../storage/SecureStorage';

interface TokenRefreshResult {
  token: string;
  refreshToken?: string;
  user?: any;
}

type AuthErrorHandler = () => void;
type TokenRefreshSuccessHandler = (token: string) => void;

export class ApiClientManager {
  private static instance: ApiClientManager;

  private _authController: FirestoreAuthController;
  private _feedController: FirestoreFeedController;
  private _postController: FirestorePostController;
  private _profileController: FirestoreProfileController;

  private onAuthError: AuthErrorHandler | null = null;
  private onTokenRefreshSuccess: TokenRefreshSuccessHandler | null = null;

  private constructor() {
    const context: FirestoreContext = {
      db: getFirestoreInstance(),
      storage: getStorageInstance(),
      getCurrentUid: () => getFirebaseAuth().currentUser?.uid ?? null,
    };

    console.log('[ApiClientManager] Initializing in standalone Firestore mode');

    this._authController = new FirestoreAuthController(context);
    this._feedController = new FirestoreFeedController(context);
    this._postController = new FirestorePostController(context);
    this._profileController = new FirestoreProfileController(context);
  }

  static getInstance(): ApiClientManager {
    if (!ApiClientManager.instance) {
      ApiClientManager.instance = new ApiClientManager();
    }

    return ApiClientManager.instance;
  }

  // ----- Token shims over Firebase Auth (no backend) -----

  setAccessToken(_token: string): void {}

  clearAccessToken(): void {}

  /**
   * Return the current Firebase ID token (auto-refreshed by the SDK).
   */
  async getValidAccessToken(): Promise<string | null> {
    const currentUser = getFirebaseAuth().currentUser;

    if (!currentUser) {
      return null;
    }

    return currentUser.getIdToken();
  }

  /**
   * Force-refresh the Firebase ID token.
   */
  async refreshToken(): Promise<TokenRefreshResult | null> {
    const currentUser = getFirebaseAuth().currentUser;

    if (!currentUser) {
      if (this.onAuthError) {
        this.onAuthError();
      }

      return null;
    }

    const token = await currentUser.getIdToken(true);

    if (this.onTokenRefreshSuccess) {
      this.onTokenRefreshSuccess(token);
    }

    return { token };
  }

  setAuthErrorHandler(handler: AuthErrorHandler): void {
    this.onAuthError = handler;
  }

  setTokenRefreshSuccessHandler(handler: TokenRefreshSuccessHandler): void {
    this.onTokenRefreshSuccess = handler;
  }

  async clearTokens(): Promise<void> {
    await SecureStorage.clearAuthToken();
    await SecureStorage.clearRefreshToken();
  }

  // ----- Controller getters -----

  get authController(): FirestoreAuthController {
    return this._authController;
  }

  get feedController(): FirestoreFeedController {
    return this._feedController;
  }

  get postController(): FirestorePostController {
    return this._postController;
  }

  get profileController(): FirestoreProfileController {
    return this._profileController;
  }
}

export default ApiClientManager;
