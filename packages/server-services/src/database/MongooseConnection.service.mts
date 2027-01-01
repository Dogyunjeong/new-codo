import mongoose from 'mongoose';

export interface MongooseConfig {
  uri: string;
}

const connectOptions: mongoose.ConnectOptions = {
  serverSelectionTimeoutMS: 15000,
  socketTimeoutMS: 45000,
  maxPoolSize: 50,
  minPoolSize: 5,
  connectTimeoutMS: 10000,
};

let connectingPromise: Promise<typeof mongoose> | null = null;

/**
 * Connect to MongoDB using the global Mongoose connection.
 *
 * Idempotent: safe to call from multiple services in the same process
 * (mono-service) or once per standalone service. All Mongoose models
 * defined via `mongoose.model()` share this single connection.
 */
export async function connectMongoose(config: MongooseConfig): Promise<typeof mongoose> {
  if (mongoose.connection.readyState === 1) {
    return mongoose;
  }

  if (!connectingPromise) {
    connectingPromise = mongoose.connect(config.uri, connectOptions);
  }

  await connectingPromise;
  return mongoose;
}

export async function mongooseHealthCheck(): Promise<boolean> {
  try {
    if (mongoose.connection.readyState !== 1) {
      return false;
    }

    await mongoose.connection.db!.admin().ping();
    return true;
  } catch (error) {
    console.error('Mongoose health check failed:', error);
    return false;
  }
}

export async function disconnectMongoose(): Promise<void> {
  connectingPromise = null;
  await mongoose.disconnect();
}
