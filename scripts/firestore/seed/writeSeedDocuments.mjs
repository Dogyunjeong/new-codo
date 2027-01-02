import {
  countRealPostTotals,
  countRealUserTotals,
  readRealJourneyTotals,
} from '../shared/countRealDocuments.mjs';
import { splitIntoChunks, writeInBatches } from '../shared/writeBatches.mjs';
import { isSeedId } from './seedIds.mjs';

// The most values one Firestore "in" query accepts.
const MAX_IDS_PER_QUERY = 30;

const writeDocuments = (firestore, documents) =>
  writeInBatches(firestore, documents, (batch, { path, data }) =>
    batch.set(firestore.doc(path), data),
  );

const writeDocumentsWithTotals = async (firestore, documents, readTotals) => {
  const documentsWithTotals = await Promise.all(
    documents.map(async ({ path, data }) => ({
      path,
      data: { ...data, ...(await readTotals(firestore, data.id)) },
    })),
  );
  await writeDocuments(firestore, documentsWithTotals);
};

/**
 * Steps that somebody added to a seed journey in the app stay, but follow the
 * journey's restored title, category, community and privacy. Private ones stay private.
 */
const updateAddedSteps = async (firestore, journeys) => {
  const journeysById = new Map(journeys.map(({ data }) => [data.id, data]));
  const snapshots = await Promise.all(
    splitIntoChunks([...journeysById.keys()], MAX_IDS_PER_QUERY).map((journeyIds) =>
      firestore.collection('posts').where('journeyId', 'in', journeyIds).get(),
    ),
  );
  const addedSteps = snapshots.flatMap(({ docs }) => docs).filter(({ id }) => !isSeedId(id));

  await writeInBatches(firestore, addedSteps, (batch, step) => {
    const journey = journeysById.get(step.get('journeyId'));
    batch.update(step.ref, {
      journeyTitle: journey.title,
      journeyCategory: journey.category,
      journeyCommunity: journey.community,
      isPrivate: journey.isPrivate || step.get('isStepPrivate') === true,
    });
  });
};

/**
 * Writes from the inside out, because every count is read from the documents
 * that are already there: likes and comments, then posts, journeys and users.
 */
export const writeSeedDocuments = async (firestore, documents) => {
  await writeDocuments(firestore, [
    ...documents.usernames,
    ...documents.accounts,
    ...documents.likes,
    ...documents.comments,
    ...documents.follows,
    ...documents.savedSteps,
  ]);
  await writeDocumentsWithTotals(firestore, documents.posts, countRealPostTotals);
  await updateAddedSteps(firestore, documents.journeys);
  await writeDocumentsWithTotals(firestore, documents.journeys, readRealJourneyTotals);
  await writeDocumentsWithTotals(firestore, documents.users, countRealUserTotals);
};
