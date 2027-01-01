import mongoose, { Schema, Document, Model, Types } from 'mongoose';

export interface FollowDoc extends Document {
  followerId: Types.ObjectId;
  followingId: Types.ObjectId;
  createdAt: Date;
}

const followSchema = new Schema<FollowDoc>(
  {
    followerId: {
      type: Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    followingId: {
      type: Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
  },
  {
    timestamps: { createdAt: true, updatedAt: false },
    collection: 'follows',
  }
);

// A user can only follow another user once.
followSchema.index({ followerId: 1, followingId: 1 }, { unique: true });

// Guard against model overwrite when imported across multiple services in one process.
export const FollowModel: Model<FollowDoc> =
  (mongoose.models.Follow as Model<FollowDoc>) ||
  mongoose.model<FollowDoc>('Follow', followSchema);
