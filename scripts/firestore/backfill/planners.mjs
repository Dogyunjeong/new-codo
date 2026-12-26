import { FieldValue, Timestamp } from 'firebase-admin/firestore';
import {
  countRealPostTotals,
  countRealUserTotals,
  readRealJourneyTotals,
} from '../shared/countRealDocuments.mjs';
import { findJourneyChanges, findPostChanges, findUserChanges } from './transformations.mjs';

// A planner reads what one page of documents needs and returns a plan for each:
//   snapshot  the document as it was read
//   changes   the fields to update; empty when the document is up to date
//   account   optional { reference, data }: the private account document to create

const planEmailMove = async (userSnapshot) => {
  const publicEmail = userSnapshot.get('email');

  if (publicEmail === undefined) {
    return { changes: {}, account: null };
  }

  const changes = { email: FieldValue.delete() };

  if (!publicEmail) {
    return { changes, account: null };
  }

  const reference = userSnapshot.ref.collection('private').doc('account');
  const existingAccount = await reference.get();

  // An account document that is already there was written later by the app.
  if (existingAccount.exists) {
    return { changes, account: null };
  }

  return {
    changes,
    account: { reference, data: { email: publicEmail, updatedAt: Timestamp.now() } },
  };
};

export const planUsers = (firestore, snapshots) =>
  Promise.all(
    snapshots.map(async (snapshot) => {
      const [realTotals, emailMove] = await Promise.all([
        countRealUserTotals(firestore, snapshot.id),
        planEmailMove(snapshot),
      ]);

      return {
        snapshot,
        changes: { ...findUserChanges(snapshot.data(), realTotals), ...emailMove.changes },
        account: emailMove.account,
      };
    }),
  );

export const planJourneys = (firestore, snapshots) =>
  Promise.all(
    snapshots.map(async (snapshot) => {
      const realTotals = await readRealJourneyTotals(firestore, snapshot.id);
      return { snapshot, changes: findJourneyChanges(snapshot.data(), realTotals), account: null };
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
      return { snapshot, changes: findPostChanges(post, journey, realTotals), account: null };
    }),
  );
};
