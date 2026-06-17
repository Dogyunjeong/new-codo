import mongoose, { Schema, Document, Model, Types } from 'mongoose';

export interface JourneyDoc extends Document {
  userId: Types.ObjectId;
  title: string;
  description?: string;
  isPrivate: boolean;
  stepsCount: number;
  createdAt: Date;
  updatedAt: Date;
}

const journeySchema = new Schema<JourneyDoc>(
  {
    userId: {
      type: Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    title: { type: String, required: true },
    description: { type: String },
    isPrivate: { type: Boolean, default: false },
    stepsCount: { type: Number, default: 0 },
  },
  {
    timestamps: true,
    collection: 'journeys',
  }
);

// Guard against model overwrite when imported across multiple services in one process.
export const JourneyModel: Model<JourneyDoc> =
  (mongoose.models.Journey as Model<JourneyDoc>) ||
  mongoose.model<JourneyDoc>('Journey', journeySchema);
