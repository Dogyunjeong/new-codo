import { UserModel, UserDoc, AuthProvider } from '@base/server-services';
import { GoogleUserInfo } from '../oauth/GoogleOAuth.service.mts';
import { AppleUserInfo } from '../oauth/AppleOAuth.service.mts';
import { FirebaseUserData } from './UserAuthentication.service.mts';

export interface AuthUser {
  id: string;
  email: string;
  displayName?: string;
  username?: string;
  photoUrl?: string;
  provider: AuthProvider;
  providerId?: string;
  firebaseUid?: string;
  emailVerified: boolean;
  createdAt: Date;
  updatedAt: Date;
  lastLoginAt?: Date;
}

export class UserRegistrationService {
  async registerFromGoogle(googleUser: GoogleUserInfo): Promise<AuthUser> {
    const existingUser = await this.findByProvider('google', googleUser.id);

    if (existingUser) {
      return existingUser;
    }

    const emailUser = await this.findByEmail(googleUser.email);

    if (emailUser) {
      throw new Error('Email already registered with different provider');
    }

    const user = await UserModel.create({
      email: googleUser.email,
      displayName: googleUser.name,
      photoUrl: googleUser.picture,
      provider: 'google',
      providerId: googleUser.id,
      emailVerified: googleUser.verified_email,
    });

    return this.mapToUser(user);
  }

  async registerFromApple(appleUser: AppleUserInfo): Promise<AuthUser> {
    const existingUser = await this.findByProvider('apple', appleUser.id);

    if (existingUser) {
      return existingUser;
    }

    const emailUser = await this.findByEmail(appleUser.email);

    if (emailUser) {
      throw new Error('Email already registered with different provider');
    }

    const user = await UserModel.create({
      email: appleUser.email,
      displayName: appleUser.name || appleUser.email.split('@')[0],
      provider: 'apple',
      providerId: appleUser.id,
      emailVerified: appleUser.email_verified,
    });

    return this.mapToUser(user);
  }

  async findById(userId: string): Promise<AuthUser | null> {
    const user = await UserModel.findById(userId);

    if (!user) {
      return null;
    }

    return this.mapToUser(user);
  }

  async findByEmail(email: string): Promise<AuthUser | null> {
    const user = await UserModel.findOne({ email });

    if (!user) {
      return null;
    }

    return this.mapToUser(user);
  }

  async findByProvider(provider: AuthProvider, providerId: string): Promise<AuthUser | null> {
    const user = await UserModel.findOne({ provider, providerId });

    if (!user) {
      return null;
    }

    return this.mapToUser(user);
  }

  async findByFirebaseUid(firebaseUid: string): Promise<AuthUser | null> {
    const user = await UserModel.findOne({ firebaseUid });

    if (!user) {
      return null;
    }

    return this.mapToUser(user);
  }

  async updateFirebaseUid(userId: string, firebaseUid: string): Promise<void> {
    await UserModel.findByIdAndUpdate(userId, { $set: { firebaseUid } });
  }

  async createFromFirebase(userData: FirebaseUserData): Promise<AuthUser> {
    const user = await UserModel.create({
      firebaseUid: userData.firebaseUid,
      email: userData.email,
      displayName: userData.displayName,
      photoUrl: userData.photoUrl,
      provider: userData.provider,
      emailVerified: userData.emailVerified,
    });

    return this.mapToUser(user);
  }

  async updateFromFirebase(userId: string, userData: FirebaseUserData): Promise<void> {
    const update: Record<string, unknown> = {
      emailVerified: userData.emailVerified,
      lastLoginAt: new Date(),
    };

    if (userData.displayName) {
      update.displayName = userData.displayName;
    }

    if (userData.photoUrl) {
      update.photoUrl = userData.photoUrl;
    }

    if (userData.provider) {
      update.provider = userData.provider;
    }

    await UserModel.findByIdAndUpdate(userId, { $set: update });
  }

  async updateLastLogin(userId: string): Promise<void> {
    await UserModel.findByIdAndUpdate(userId, { $set: { lastLoginAt: new Date() } });
  }

  private mapToUser(doc: UserDoc): AuthUser {
    return {
      id: doc._id!.toString(),
      email: doc.email,
      displayName: doc.displayName,
      username: doc.username,
      photoUrl: doc.photoUrl,
      provider: doc.provider,
      providerId: doc.providerId,
      firebaseUid: doc.firebaseUid,
      emailVerified: doc.emailVerified,
      createdAt: doc.createdAt,
      updatedAt: doc.updatedAt,
      lastLoginAt: doc.lastLoginAt,
    };
  }
}
