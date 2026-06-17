import mongoose, { Schema, Document, Model } from 'mongoose';

export type AuthProvider = 'google' | 'apple' | 'email';

export interface UserDoc extends Document {
  username?: string;
  email: string;
  displayName?: string;
  photoUrl?: string;
  firebaseUid?: string;
  emailVerified: boolean;
  provider: AuthProvider;
  providerId?: string;
  lastLoginAt?: Date;
  createdAt: Date;
  updatedAt: Date;
}

export interface CreateUserData {
  username?: string;
  email: string;
  displayName?: string;
  photoUrl?: string;
  firebaseUid?: string;
  emailVerified?: boolean;
  provider: AuthProvider;
  providerId?: string;
}

export interface UpdateUserData {
  username?: string;
  displayName?: string;
  photoUrl?: string;
  emailVerified?: boolean;
  firebaseUid?: string;
  lastLoginAt?: Date;
}

const userSchema = new Schema<UserDoc>(
  {
    username: { type: String, unique: true, sparse: true },
    email: { type: String, required: true, unique: true },
    displayName: { type: String },
    photoUrl: { type: String },
    firebaseUid: { type: String, unique: true, sparse: true },
    emailVerified: { type: Boolean, default: false },
    provider: { type: String, enum: ['google', 'apple', 'email'], required: true },
    providerId: { type: String },
    lastLoginAt: { type: Date },
  },
  {
    timestamps: true,
    toJSON: {
      virtuals: true,
      versionKey: false,
      transform: (_doc, ret: Record<string, any>) => {
        ret.id = ret._id?.toString();
        delete ret._id;
        return ret;
      },
    },
  }
);

// Guard against model overwrite when imported across multiple services in one process.
export const UserModel: Model<UserDoc> =
  (mongoose.models.User as Model<UserDoc>) || mongoose.model<UserDoc>('User', userSchema);
