import bcrypt from 'bcryptjs';
import crypto from 'crypto';
import { UserModel } from '@base/server-services';
import { CredentialModel } from '../../models/Credential.model.mts';

export interface EmailPasswordAuthData {
  email: string;
  password: string;
  deviceId?: string;
  userAgent?: string;
  ipAddress?: string;
}

export interface EmailPasswordSignupData extends EmailPasswordAuthData {
  name: string;
  username?: string;
}

export interface EmailPasswordUser {
  id: string;
  email: string;
  displayName?: string;
  username?: string;
  isVerified: boolean;
  firebaseUid?: string;
  createdAt: Date;
}

export class EmailPasswordAuthService {
  private readonly SALT_ROUNDS = 10;

  async signup(signupData: EmailPasswordSignupData): Promise<EmailPasswordUser> {
    const { email, password, name, username } = signupData;
    const normalizedEmail = email.toLowerCase();

    const existingUser = await UserModel.findOne({ email: normalizedEmail });

    if (existingUser) {
      throw new Error('User with this email already exists');
    }

    const passwordHash = await bcrypt.hash(password, this.SALT_ROUNDS);

    const user = await UserModel.create({
      email: normalizedEmail,
      displayName: name,
      username: username || normalizedEmail.split('@')[0],
      provider: 'email',
      emailVerified: false,
    });

    await CredentialModel.create({
      userId: user._id,
      passwordHash,
    });

    return this.mapToUser(user);
  }

  async login(authData: EmailPasswordAuthData): Promise<EmailPasswordUser> {
    const { email, password } = authData;
    const normalizedEmail = email.toLowerCase();

    const user = await UserModel.findOne({ email: normalizedEmail, provider: 'email' });

    if (!user) {
      throw new Error('Invalid email or password');
    }

    const credential = await CredentialModel.findOne({ userId: user._id });

    if (!credential) {
      throw new Error('Invalid email or password');
    }

    const isValidPassword = await bcrypt.compare(password, credential.passwordHash);

    if (!isValidPassword) {
      throw new Error('Invalid email or password');
    }

    user.lastLoginAt = new Date();
    await user.save();

    return this.mapToUser(user);
  }

  async changePassword(userId: string, oldPassword: string, newPassword: string): Promise<void> {
    const credential = await CredentialModel.findOne({ userId });

    if (!credential) {
      throw new Error('User not found');
    }

    const isValidPassword = await bcrypt.compare(oldPassword, credential.passwordHash);

    if (!isValidPassword) {
      throw new Error('Current password is incorrect');
    }

    credential.passwordHash = await bcrypt.hash(newPassword, this.SALT_ROUNDS);
    await credential.save();
  }

  async resetPasswordRequest(email: string): Promise<string> {
    const user = await UserModel.findOne({ email: email.toLowerCase() });

    if (!user) {
      return 'If the email exists, a reset link has been sent';
    }

    const resetToken = crypto.randomUUID();
    const resetTokenExpiry = new Date(Date.now() + 3600000); // 1 hour

    await CredentialModel.findOneAndUpdate(
      { userId: user._id },
      { $set: { resetToken, resetTokenExpiry } }
    );

    return resetToken;
  }

  async resetPassword(resetToken: string, newPassword: string): Promise<void> {
    const credential = await CredentialModel.findOne({ resetToken });

    if (!credential) {
      throw new Error('Invalid or expired reset token');
    }

    if (!credential.resetTokenExpiry || new Date() > credential.resetTokenExpiry) {
      throw new Error('Reset token has expired');
    }

    credential.passwordHash = await bcrypt.hash(newPassword, this.SALT_ROUNDS);
    credential.resetToken = undefined;
    credential.resetTokenExpiry = undefined;
    await credential.save();
  }

  private mapToUser(doc: {
    _id: unknown;
    email: string;
    displayName?: string;
    username?: string;
    emailVerified: boolean;
    firebaseUid?: string;
    createdAt: Date;
  }): EmailPasswordUser {
    return {
      id: String(doc._id),
      email: doc.email,
      displayName: doc.displayName,
      username: doc.username,
      isVerified: doc.emailVerified,
      firebaseUid: doc.firebaseUid,
      createdAt: doc.createdAt,
    };
  }
}
