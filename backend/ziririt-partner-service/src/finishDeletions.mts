import Fastify from 'fastify';
import { readConfig } from './config.mts';
import { connectToFirestore } from './firestoreAccess.mts';
import { loggerOptions } from './logging.mts';
import { finishOldDeletions } from './unfinishedDeletions.mts';

// The command `yarn finish-deletions`. It ends by itself, unlike the service in index.mts.

// Only for its log, which leaves out whatever could tell who somebody is.
const { log } = Fastify({ logger: loggerOptions });
const db = connectToFirestore(readConfig(process.env).ziriritProjectId);
const { finishedCount, errors } = await finishOldDeletions(db);

errors.forEach((err) => log.error({ err }, 'A deletion could not be finished'));
log.info({ finishedCount, failedCount: errors.length }, 'Looked for deletions that broke off');

await db.terminate();
// Lets whatever started the command notice that somebody has to look.
process.exitCode = errors.length > 0 ? 1 : 0;
