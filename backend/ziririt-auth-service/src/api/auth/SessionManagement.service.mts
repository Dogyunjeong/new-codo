import crypto from 'crypto';
import { SessionModel, SessionDoc } from '../../models/Session.model.mts';

export interface SessionData {
  userId: string;
  refreshToken: string;
  deviceId?: string;
  deviceType?: string;
  ipAddress?: string;
  userAgent?: string;
}

export interface Session {
  id: string;
  userId: string;
  refreshTokenHash: string;
  deviceId?: string;
  deviceType?: string;
  ipAddress?: string;
  userAgent?: string;
  expiresAt: Date;
  createdAt: Date;
  lastUsedAt?: Date;
}

export class SessionManagementService {
  private sessionDuration = 7 * 24 * 60 * 60 * 1000; // 7 days in milliseconds

  /**
   * Create and store a new session
   */
  async createSession(data: SessionData): Promise<Session> {
    const refreshTokenHash = this.hashToken(data.refreshToken);
    const expiresAt = new Date(Date.now() + this.sessionDuration);

    const session = await SessionModel.create({
      userId: data.userId,
      refreshTokenHash,
      expiresAt,
      deviceId: data.deviceId,
      deviceType: data.deviceType,
      ipAddress: data.ipAddress,
      userAgent: data.userAgent,
      lastUsedAt: new Date(),
    });

    return this.mapToSession(session);
  }

  /**
   * Validate a session by refresh token (must not be expired)
   */
  async validateSession(refreshToken: string): Promise<Session | null> {
    const refreshTokenHash = this.hashToken(refreshToken);

    const session = await SessionModel.findOneAndUpdate(
      { refreshTokenHash, expiresAt: { $gt: new Date() } },
      { $set: { lastUsedAt: new Date() } },
      { new: true }
    );

    if (!session) {
      return null;
    }

    return this.mapToSession(session);
  }

  /**
   * Rotate the refresh token on an existing session
   */
  async rotateRefreshToken(oldToken: string, newToken: string): Promise<Session | null> {
    const oldTokenHash = this.hashToken(oldToken);
    const newTokenHash = this.hashToken(newToken);
    const newExpiresAt = new Date(Date.now() + this.sessionDuration);

    const session = await SessionModel.findOneAndUpdate(
      { refreshTokenHash: oldTokenHash, expiresAt: { $gt: new Date() } },
      { $set: { refreshTokenHash: newTokenHash, expiresAt: newExpiresAt, lastUsedAt: new Date() } },
      { new: true }
    );

    if (!session) {
      return null;
    }

    return this.mapToSession(session);
  }

  /**
   * Invalidate a single session by refresh token
   */
  async invalidateSession(refreshToken: string): Promise<void> {
    const refreshTokenHash = this.hashToken(refreshToken);
    await SessionModel.deleteOne({ refreshTokenHash });
  }

  /**
   * Invalidate all sessions for a user
   */
  async invalidateAllUserSessions(userId: string): Promise<void> {
    await SessionModel.deleteMany({ userId });
  }

  /**
   * Get all active sessions for a user
   */
  async getUserSessions(userId: string): Promise<Session[]> {
    const sessions = await SessionModel.find({
      userId,
      expiresAt: { $gt: new Date() },
    }).sort({ lastUsedAt: -1 });

    return sessions.map((session) => this.mapToSession(session));
  }

  /**
   * Clean up expired sessions
   */
  async cleanupExpiredSessions(): Promise<number> {
    const result = await SessionModel.deleteMany({ expiresAt: { $lte: new Date() } });
    return result.deletedCount || 0;
  }

  private hashToken(token: string): string {
    return crypto.createHash('sha256').update(token).digest('hex');
  }

  private mapToSession(doc: SessionDoc): Session {
    return {
      id: doc._id!.toString(),
      userId: doc.userId.toString(),
      refreshTokenHash: doc.refreshTokenHash,
      deviceId: doc.deviceId,
      deviceType: doc.deviceType,
      ipAddress: doc.ipAddress,
      userAgent: doc.userAgent,
      expiresAt: doc.expiresAt,
      createdAt: doc.createdAt,
      lastUsedAt: doc.lastUsedAt,
    };
  }
}
