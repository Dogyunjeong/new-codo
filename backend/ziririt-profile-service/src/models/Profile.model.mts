import mongoose, { Schema, Document, Model, Types } from 'mongoose';

export interface ProfileDoc extends Document {
  userId: Types.ObjectId;
  bio?: string;
  isPrivate: boolean;
  followersCount: number;
  followingCount: number;
  stepsCount: number;
  journeysCount: number;
  createdAt: Date;
  updatedAt: Date;
}

const profileSchema = new Schema<ProfileDoc>(
  {
    userId: {
      type: Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      unique: true,
      index: true,
    },
    bio: { type: String, default: '' },
    isPrivate: { type: Boolean, default: false },
    followersCount: { type: Number, default: 0 },
    followingCount: { type: Number, default: 0 },
    stepsCount: { type: Number, default: 0 },
    journeysCount: { type: Number, default: 0 },
  },
  {
    timestamps: true,
    collection: 'profiles',
  }
);

// Guard against model overwrite when imported across multiple services in one process.
export const ProfileModel: Model<ProfileDoc> =
  (mongoose.models.Profile as Model<ProfileDoc>) ||
  mongoose.model<ProfileDoc>('Profile', profileSchema);
