import mongoose, { Schema, Document, Model, Types } from 'mongoose';

/**
 * Stores email/password credentials separately from the shared users collection.
 * The shared UserModel schema (owned by auth, defined in server-services) has no
 * password field, so password hashes and reset tokens live here, keyed by userId.
 */
export interface CredentialDoc extends Document {
  userId: Types.ObjectId;
  passwordHash: string;
  resetToken?: string;
  resetTokenExpiry?: Date;
  createdAt: Date;
  updatedAt: Date;
}

const credentialSchema = new Schema<CredentialDoc>(
  {
    userId: { type: Schema.Types.ObjectId, ref: 'User', required: true, unique: true, index: true },
    passwordHash: { type: String, required: true },
    resetToken: { type: String, index: true, sparse: true },
    resetTokenExpiry: { type: Date },
  },
  {
    timestamps: true,
  }
);

export const CredentialModel: Model<CredentialDoc> =
  (mongoose.models.Credential as Model<CredentialDoc>) ||
  mongoose.model<CredentialDoc>('Credential', credentialSchema);
