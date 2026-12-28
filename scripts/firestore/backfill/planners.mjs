import { FieldValue, Timestamp } from 'firebase-admin/firestore';
import {
  countRealPostTotals,
  countRealUserTotals,
  readPostsOfJourney,
} from '../shared/countRealDocuments.mjs';
import { findCoverRemoval, getJourneyTotals } from '../shared/stepTotals.mjs';
import { findJourneyChanges, findPostChanges, findUserChanges } from './transformations.mjs';
import { planUsername } from './usernames.mjs';

// A planner reads what one page of documents needs and returns a plan for each:
//   snapshot      the document as it was read
//   changes       the fields to update
//   newDocuments  documents to create with it, each { reference, data }
// Without changes and new documents the document is up to date.

const planEmailMove = async (userSnapshot) => {
  const publicEmail = userSnapshot.get('email');

  if (publicEmail === undefined) {
    return { changes: {}, newDocuments: [] };
  }

  const changes = { email: FieldValue.delete() };

  if (!publicEmail) {
    return { changes, newDocuments: [] };
  }

  const reference = userSnapshot.ref.collection('private').doc('account');
  const existingAccount = await reference.get();

  // An account document that is already there was written later by the app.
  if (existingAccount.exists) {
    return { changes, newDocuments: [] };
  }

  return {
    changes,
    newDocuments: [{ reference, data: { email: publicEmail, updatedAt: Timestamp.now() } }],
  };
};

/** `oldestUsernameOwners` comes from findOldestUsernameOwners. */
export const planUsers = (firestore, snapshots, oldestUsernameOwners) =>
  Promise.all(
    snapshots.map(async (snapshot) => {
      const [realTotals, emailMove, { fields, reservation }] = await Promise.all([
        countRealUserTotals(firestore, snapshot.id),
        planEmailMove(snapshot),
        planUsername(firestore, snapshot, oldestUsernameOwners),
      ]);

      return {
        snapshot,
        changes: { ...findUserChanges(snapshot.data(), fields, realTotals), ...emailMove.changes },
        newDocuments: [...emailMove.newDocuments, reservation].filter(Boolean),
      };
    }),
  );

export const planJourneys = (firestore, snapshots) =>
  Promise.all(
    snapshots.map(async (snapshot) => {
      const journey = snapshot.data();
      const posts = await readPostsOfJourney(firestore, snapshot.id);
      const changes = {
        ...findJourneyChanges(journey, getJourneyTotals(posts)),
        ...findCoverRemoval(journey, posts),
      };
      return { snapshot, changes, newDocuments: [] };
    }),
  );

const isDocumentId = (value) =>
  typeof value === 'string' && value.length > 0 && !value.includes('/');

const readJourneysById = async (firestore, postSnapshots) => {
  const journeyIds = postSnapshots
    .map((snapshot) => snapshot.get('journeyId'))
    .filter(isDocumentId);
  const references = [...new Set(journeyIds)].map((id) => firestore.collection('journeys').doc(id));

  if (references.length === 0) {
    return new Map();
  }

  const journeys = await firestore.getAll(...references);
  return new Map(
    journeys.filter((journey) => journey.exists).map((journey) => [journey.id, journey.data()]),
  );
};

export const planPosts = async (firestore, snapshots) => {
  const journeysById = await readJourneysById(firestore, snapshots);

  return Promise.all(
    snapshots.map(async (snapshot) => {
      const post = snapshot.data();
      const journey = journeysById.get(post.journeyId) ?? null;
      const realTotals = await countRealPostTotals(firestore, snapshot.id);
      return { snapshot, changes: findPostChanges(post, journey, realTotals), newDocuments: [] };
    }),
  );
};
