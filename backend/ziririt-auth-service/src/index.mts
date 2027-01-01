import Fastify from 'fastify';
import cors from '@fastify/cors';
import { getAppConfig } from './configs/app.config.mts';
import { authRoutes } from './api/auth/auth.routes.mts';
import { connectMongoose, mongooseHealthCheck, disconnectMongoose } from '@base/server-services';

const appConfig = getAppConfig();

const server = Fastify({
  logger: true,
});

// Register CORS
await server.register(cors, {
  origin: [
    'http://localhost:8081',     // Expo web
    'http://localhost:19000',    // Expo classic
    'http://localhost:19006',    // Expo web classic
    'http://10.0.2.2:8081',     // Android emulator
    'http://192.168.*.*:*',     // Local network
    'exp://*',                   // Expo client
    /^http:\/\/192\.168\.\d{1,3}\.\d{1,3}:\d+$/, // Local network IPs
    /^http:\/\/10\.\d{1,3}\.\d{1,3}\.\d{1,3}:\d+$/, // Private network IPs
    true                         // Allow all origins in development
  ],
  credentials: true,
  methods: ['GET', 'POST', 'PUT', 'DELETE', 'OPTIONS']
});

// Register routes with /api/auth prefix
server.register(authRoutes, { prefix: '/api/auth' });

// Start server
const start = async (): Promise<void> => {
  try {
    // Connect to MongoDB via the shared global Mongoose connection
    await connectMongoose({ uri: appConfig.databaseUrl });

    // Check database health
    const isHealthy = await mongooseHealthCheck();
    if (!isHealthy) {
      throw new Error('Database health check failed');
    }

    await server.listen({
      host: '0.0.0.0',
      port: appConfig.port
    });
    console.log(`${appConfig.serviceName} running on port ${appConfig.port}`);
  } catch (error) {
    console.error('Error starting auth service:', error);
    process.exit(1);
  }
};

// Graceful shutdown
process.on('SIGINT', async () => {
  console.log('Received SIGINT, shutting down gracefully');
  await disconnectMongoose();
  process.exit(0);
});

process.on('SIGTERM', async () => {
  console.log('Received SIGTERM, shutting down gracefully');
  await disconnectMongoose();
  process.exit(0);
});

start();
