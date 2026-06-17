import { v4 as uuidv4 } from 'uuid';
import { JWTService, TokenResponse, AuthProvider } from '@base/server-services';
import { UserRegistrationService, AuthUser } from './UserRegistration.service.mts';
import { SessionManagementService } from './SessionManagement.service.mts';
import { GoogleOAuthService, GoogleAuthData } from '../oauth/GoogleOAuth.service.mts';
import { AppleOAuthService, AppleAuthData } from '../oauth/AppleOAuth.service.mts';
import { EmailPasswordAuthService, EmailPasswordAuthData, EmailPasswordSignupData } from './EmailPasswordAuth.service.mts';

export interface AuthConfig {
  jwtSecret: string;
  jwtRefreshSecret: string;
  jwtExpiresIn: string;
  jwtRefreshExpiresIn: string;
  googleClientId: string;
  appleClientId: string;
}

export interface FirebaseUserData {
  firebaseUid: string;
  email: string | null;
  displayName: string | null;
  photoUrl: string | null;
  provider: AuthProvider;
  emailVerified: boolean;
}

type TokenUser = {
  id: string;
  email: string;
  displayName: string;
  isVerified: boolean;
  firebaseUid?: string;
  provider?: string;
};

export class UserAuthenticationService {
  private userRegistrationService: UserRegistrationService;
  private sessionService: SessionManagementService;
  private jwtService: JWTService;
  private googleOAuthService: GoogleOAuthService;
  private appleOAuthService: AppleOAuthService;
  private emailPasswordAuthService: EmailPasswordAuthService;

  constructor(config: AuthConfig) {
    this.userRegistrationService = new UserRegistrationService();
    this.sessionService = new SessionManagementService();
    this.jwtService = new JWTService({
      accessTokenSecret: config.jwtSecret,
      refreshTokenSecret: config.jwtRefreshSecret,
      accessTokenExpiresIn: config.jwtExpiresIn,
      refreshTokenExpiresIn: config.jwtRefreshExpiresIn,
    });
    this.googleOAuthService = new GoogleOAuthService(config.googleClientId);
    this.appleOAuthService = new AppleOAuthService(config.appleClientId);
    this.emailPasswordAuthService = new EmailPasswordAuthService();
  }

  async authenticateWithGoogle(authData: GoogleAuthData): Promise<TokenResponse> {
    try {
      const googleUser = await this.googleOAuthService.authenticate(authData);
      const user = await this.userRegistrationService.registerFromGoogle(googleUser);

      await this.userRegistrationService.updateLastLogin(user.id);

      const tokenResponse = this.issueTokens(user);
      await this.sessionService.createSession({
        userId: user.id,
        refreshToken: tokenResponse.refreshToken,
      });

      return tokenResponse;
    } catch (error) {
      throw new Error(`Google authentication failed: ${error instanceof Error ? error.message : 'Unknown error'}`);
    }
  }

  async authenticateWithApple(authData: AppleAuthData): Promise<TokenResponse> {
    try {
      const appleUser = await this.appleOAuthService.authenticate(authData);
      const user = await this.userRegistrationService.registerFromApple(appleUser);

      await this.userRegistrationService.updateLastLogin(user.id);

      const tokenResponse = this.issueTokens(user);
      await this.sessionService.createSession({
        userId: user.id,
        refreshToken: tokenResponse.refreshToken,
      });

      return tokenResponse;
    } catch (error) {
      throw new Error(`Apple authentication failed: ${error instanceof Error ? error.message : 'Unknown error'}`);
    }
  }

  async refreshAccessToken(refreshToken: string): Promise<TokenResponse> {
    try {
      const tokenVerification = this.jwtService.verifyRefreshToken(refreshToken);

      if (!tokenVerification.valid || !tokenVerification.payload) {
        throw new Error('Invalid refresh token');
      }

      const session = await this.sessionService.validateSession(refreshToken);

      if (!session) {
        throw new Error('Refresh token not found or expired');
      }

      const user = await this.userRegistrationService.findById(session.userId);

      if (!user) {
        throw new Error('User not found');
      }

      const tokenResponse = this.issueTokens(user);
      await this.sessionService.rotateRefreshToken(refreshToken, tokenResponse.refreshToken);

      return tokenResponse;
    } catch (error) {
      throw new Error(`Token refresh failed: ${error instanceof Error ? error.message : 'Unknown error'}`);
    }
  }

  async logout(refreshToken: string): Promise<void> {
    await this.sessionService.invalidateSession(refreshToken);
  }

  async authenticateWithEmailPassword(authData: EmailPasswordAuthData): Promise<TokenResponse> {
    try {
      const user = await this.emailPasswordAuthService.login(authData);
      const tokenResponse = this.issueTokens({
        id: user.id,
        email: user.email,
        displayName: user.displayName || user.username || user.email,
        isVerified: user.isVerified,
        firebaseUid: user.firebaseUid,
        provider: 'email',
      });

      await this.sessionService.createSession({
        userId: user.id,
        refreshToken: tokenResponse.refreshToken,
      });

      return {
        ...tokenResponse,
        user: {
          id: user.id,
          userId: user.id,
          email: user.email,
          displayName: user.displayName || user.username || user.email,
          isVerified: user.isVerified,
          firebaseUid: user.firebaseUid,
        },
      };
    } catch (error) {
      throw new Error(`Email/password authentication failed: ${error instanceof Error ? error.message : 'Unknown error'}`);
    }
  }

  async signupWithEmailPassword(signupData: EmailPasswordSignupData): Promise<TokenResponse> {
    try {
      const user = await this.emailPasswordAuthService.signup(signupData);
      const tokenResponse = this.issueTokens({
        id: user.id,
        email: user.email,
        displayName: user.displayName || user.username || user.email,
        isVerified: user.isVerified,
        firebaseUid: user.firebaseUid,
        provider: 'email',
      });

      await this.sessionService.createSession({
        userId: user.id,
        refreshToken: tokenResponse.refreshToken,
      });

      return {
        ...tokenResponse,
        user: {
          id: user.id,
          userId: user.id,
          email: user.email,
          displayName: user.displayName || user.username || user.email,
          isVerified: user.isVerified,
          firebaseUid: user.firebaseUid,
        },
      };
    } catch (error) {
      throw new Error(`Signup failed: ${error instanceof Error ? error.message : 'Unknown error'}`);
    }
  }

  async getUserById(userId: string): Promise<AuthUser | null> {
    return this.userRegistrationService.findById(userId);
  }

  verifyAccessToken(token: string) {
    return this.jwtService.verifyAccessToken(token);
  }

  async findOrCreateByFirebaseUid(userData: FirebaseUserData): Promise<AuthUser> {
    try {
      let user = await this.userRegistrationService.findByFirebaseUid(userData.firebaseUid);

      if (!user && userData.email) {
        const emailUser = await this.userRegistrationService.findByEmail(userData.email);

        if (emailUser) {
          await this.userRegistrationService.updateFirebaseUid(emailUser.id, userData.firebaseUid);
          user = emailUser;
        }
      }

      if (!user) {
        return this.userRegistrationService.createFromFirebase(userData);
      }

      await this.userRegistrationService.updateFromFirebase(user.id, userData);

      return user;
    } catch (error) {
      throw new Error(`Failed to find or create user: ${error instanceof Error ? error.message : 'Unknown error'}`);
    }
  }

  async updateLastLogin(userId: string): Promise<void> {
    await this.userRegistrationService.updateLastLogin(userId);
  }

  generateAccessToken(user: AuthUser): string {
    return this.jwtService.generateAccessToken({
      userId: user.id,
      email: user.email,
      displayName: user.displayName || user.username || user.email,
      isVerified: user.emailVerified,
      firebaseUid: user.firebaseUid,
      provider: user.provider,
    });
  }

  generateRefreshToken(user: AuthUser): string {
    return this.jwtService.generateRefreshToken({
      userId: user.id,
      tokenId: uuidv4(),
    });
  }

  private issueTokens(user: TokenUser | AuthUser): TokenResponse {
    return this.jwtService.generateTokenPair(this.buildTokenUser(user), uuidv4());
  }

  private buildTokenUser(user: TokenUser | AuthUser): TokenUser {
    const isVerified = 'isVerified' in user ? user.isVerified : user.emailVerified;

    return {
      id: user.id,
      email: user.email,
      displayName: user.displayName || ('username' in user ? user.username : undefined) || user.email,
      isVerified: isVerified ?? false,
      firebaseUid: user.firebaseUid,
      provider: user.provider,
    };
  }
}
