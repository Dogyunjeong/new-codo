import { queryByIdPrefix } from '../shared/idPrefixQuery.mjs';
import { writeInBatches } from '../shared/writeBatches.mjs';
import { isSeedId, SEED_ID_PREFIX } from './seedIds.mjs';

const findSeedReferences = async (collection) => {
  const snapshot = await queryByIdPrefix(collection, SEED_ID_PREFIX).select().get();
  return snapshot.docs.map((document) => document.ref);
};

const findNestedSeedReferences = async (parentReferences, collectionName) => {
  const references = await Promise.all(
    parentReferences.map((parent) => findSeedReferences(parent.collection(collectionName))),
  );
  return references.flat();
};

const findUsernamesOfSeedPeople = async (firestore) => {
  const snapshot = await firestore
    .collection('usernames')
    .where('userId', '>=', SEED_ID_PREFIX)
    .where('userId', '<=', `${SEED_ID_PREFIX}\uf8ff`)
    .get();
  return snapshot.docs.map((document) => document.ref);
};

/** A follow between two seed people. One that involves anybody else is not ours. */
const isFollowBetweenSeedPeople = (reference) => reference.id.split('_').every(isSeedId);

/**
 * Deletes what an earlier run made, or a seed person did to a seed step in the
 * app, and that is not part of the seed data now. The same goes for usernames
 * that seed people chose in the app. Everything else stays: other people's
 * documents, and steps, journeys and comments added in the app.
 */
export const deleteStaleSeedDocuments = async (firestore, currentPaths) => {
  const [users, journeys, posts, follows] = await Promise.all(
    ['users', 'journeys', 'posts', 'follows'].map((name) =>
      findSeedReferences(firestore.collection(name)),
    ),
  );
  const [usernames, savedSteps, comments, likes] = await Promise.all([
    findUsernamesOfSeedPeople(firestore),
    findNestedSeedReferences(users, 'savedSteps'),
    findNestedSeedReferences(posts, 'comments'),
    findNestedSeedReferences(posts, 'likes'),
  ]);
  const isStale = (reference) => !currentPaths.has(reference.path);

  await writeInBatches(
    firestore,
    [
      ...usernames,
      ...savedSteps,
      ...comments,
      ...likes,
      ...follows.filter(isFollowBetweenSeedPeople),
    ].filter(isStale),
    (batch, reference) => batch.delete(reference),
  );
  // These may hold documents of their own, which must go with them.
  await Promise.all(
    [...users, ...journeys, ...posts]
      .filter(isStale)
      .map((reference) => firestore.recursiveDelete(reference)),
  );
};
