import { FieldPath } from 'firebase-admin/firestore';
import { queryByIdPrefix } from '../shared/idPrefixQuery.mjs';
import { MAX_WRITES_PER_BATCH } from '../shared/writeBatches.mjs';
import { applyPlans, hasChanges } from './applyPlans.mjs';
import { planJourneys, planPosts, planUsers } from './planners.mjs';
import { findOldestUsernameOwners } from './usernames.mjs';

// A document needs at most three writes (a user, its private account and its
// username), so a page always fits in one batch.
const PAGE_SIZE = Math.floor(MAX_WRITES_PER_BATCH / 3);

// Users first, so public emails disappear as early as possible.
const listCollections = (oldestUsernameOwners) => [
  {
    name: 'users',
    planDocuments: (firestore, snapshots) => planUsers(firestore, snapshots, oldestUsernameOwners),
  },
  { name: 'journeys', planDocuments: planJourneys },
  { name: 'posts', planDocuments: planPosts },
];

const queryDocuments = (firestore, collectionName, idPrefix) => {
  const collection = firestore.collection(collectionName);

  if (!idPrefix) {
    return collection.orderBy(FieldPath.documentId());
  }

  return queryByIdPrefix(collection, idPrefix);
};

const readPage = async ({ firestore, idPrefix }, collectionName, lastSnapshot) => {
  const query = queryDocuments(firestore, collectionName, idPrefix).limit(PAGE_SIZE);

  if (!lastSnapshot) {
    return (await query.get()).docs;
  }

  return (await query.startAfter(lastSnapshot).get()).docs;
};

const backfillCollection = async (options, { name, planDocuments }, lastSnapshot = null) => {
  const { firestore, shouldApply } = options;
  const snapshots = await readPage(options, name, lastSnapshot);

  if (snapshots.length === 0) {
    return { readCount: 0, changedPlans: [] };
  }

  const plans = await planDocuments(firestore, snapshots);
  const changedPlans = plans.filter(hasChanges);

  if (shouldApply) {
    await applyPlans(firestore, planDocuments, changedPlans);
  }

  const nextPages = await backfillCollection(options, { name, planDocuments }, snapshots.at(-1));

  return {
    readCount: snapshots.length + nextPages.readCount,
    changedPlans: [...changedPlans, ...nextPages.changedPlans],
  };
};

/**
 * Brings every user, journey and post to the current data contract. Without
 * `shouldApply` nothing is written and the result says what would change. With
 * `idPrefix` only documents whose id starts with it are looked at.
 *
 * Returns, for each collection, { name, readCount, changedPlans }.
 */
export const runBackfill = async (options) => {
  const collections = listCollections(await findOldestUsernameOwners(options.firestore));

  return collections.reduce(async (previousResults, collection) => {
    const results = await previousResults;
    const result = await backfillCollection(options, collection);
    return [...results, { name: collection.name, ...result }];
  }, Promise.resolve([]));
};
