import { buildApp } from './app.mts';
import { readConfig } from './config.mts';
import { connectToFirestore } from './firestoreAccess.mts';
import { loggerOptions } from './logging.mts';
import { createLearnerIdentification } from './login.mts';
import { createSignedTokenReader, readUnsignedToken } from './loginTokens.mts';

const config = readConfig(process.env);
const readToken = config.areUnsignedTokensAllowed ? readUnsignedToken : createSignedTokenReader();
const db = connectToFirestore(config.ziriritProjectId);
const app = buildApp({
  db,
  identifyLearner: createLearnerIdentification(readToken, config.partnerProjects),
  logger: loggerOptions,
});

const stop = async (): Promise<void> => {
  // Takes no new requests, and answers those that it has.
  await app.close();
  await db.terminate();
  // PM2 keeps a channel to this process open, so it would never end by itself.
  process.exit();
};

['SIGINT', 'SIGTERM'].forEach((signal) => process.once(signal, () => void stop()));

await app.listen({ port: config.port, host: '0.0.0.0' });
