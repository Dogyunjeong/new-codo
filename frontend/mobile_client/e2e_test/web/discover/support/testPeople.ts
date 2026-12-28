import { randomUUID } from 'node:crypto';
import type { JourneyCategory } from '@base/shared-types';
import type { SignInCredentials } from '../../helpers/signIn';
import { getEmulatorAuth, getEmulatorFirestore } from './emulatorAdmin';

const DAY_IN_MS = 24 * 60 * 60 * 1000;
const MINUTE_IN_MS = 60 * 1000;

// Older than every seeded step, so test documents never push the seeded ones
// out of the first page of "All" while another test looks at it.
const TEST_DOCUMENTS_TIME = Date.now() - 500 * DAY_IN_MS;

export interface TestPerson {
  id: string;
  displayName: string;
  credentials: SignInCredentials;
}

interface TestJourneyInput {
  owner: TestPerson;
  title: string;
  category: JourneyCategory;
  isPrivate?: boolean;
  /** One step per text, the first one newest */
  stepContents: string[];
  hashtags?: string[];
}

export interface TestJourney {
  id: string;
  stepIds: string[];
}

/** A word no other document has, for names, titles and hashtags that a test searches for. */
export const createUniqueWord = (): string => `zz${randomUUID().replaceAll('-', '').slice(0, 10)}`;

export const createTestPerson = async (displayName: string): Promise<TestPerson> => {
  const id = `e2e-${randomUUID()}`;
  const username = id.replaceAll('-', '').slice(0, 24);
  const credentials = { email: `${username}@example.com`, password: 'password123' };
  const createdAt = new Date(TEST_DOCUMENTS_TIME);

  await getEmulatorAuth().createUser({ uid: id, ...credentials, displayName });
  await getEmulatorFirestore()
    .doc(`users/${id}`)
    .set({
      id,
      username,
      displayName,
      displayNameLower: displayName.toLowerCase(),
      interests: [],
      isPrivate: false,
      followersCount: 0,
      followingCount: 0,
      journeysCount: 0,
      stepsCount: 0,
      createdAt,
      updatedAt: createdAt,
    });

  return { id, displayName, credentials };
};

export const createTestJourney = async ({
  owner,
  title,
  category,
  isPrivate = false,
  stepContents,
  hashtags = [],
}: TestJourneyInput): Promise<TestJourney> => {
  const firestore = getEmulatorFirestore();
  const batch = firestore.batch();
  const journeyId = `e2e-${randomUUID()}`;
  const newestStepAt = new Date(TEST_DOCUMENTS_TIME);

  batch.set(firestore.doc(`journeys/${journeyId}`), {
    id: journeyId,
    userId: owner.id,
    title,
    titleLower: title.toLowerCase(),
    description: 'Made by an end-to-end test.',
    category,
    emoji: '🧪',
    color: '#5F7FC9',
    isPrivate,
    stepsCount: stepContents.length,
    lastStepAt: newestStepAt,
    createdAt: newestStepAt,
    updatedAt: newestStepAt,
  });

  const stepIds = stepContents.map((content, index) => {
    const stepId = `e2e-${randomUUID()}`;
    const createdAt = new Date(TEST_DOCUMENTS_TIME - index * MINUTE_IN_MS);
    batch.set(firestore.doc(`posts/${stepId}`), {
      id: stepId,
      userId: owner.id,
      journeyId,
      journeyTitle: title,
      journeyCategory: category,
      isPrivate,
      content,
      mediaFiles: [],
      hashtags,
      isMilestone: false,
      moment: null,
      likesCount: 0,
      commentsCount: 0,
      happenedAt: createdAt,
      createdAt,
      updatedAt: createdAt,
    });
    return stepId;
  });

  await batch.commit();

  return { id: journeyId, stepIds };
};

export const followAsTestPerson = async (
  follower: TestPerson,
  followedPerson: TestPerson,
): Promise<void> => {
  const firestore = getEmulatorFirestore();

  await Promise.all([
    firestore.doc(`follows/${follower.id}_${followedPerson.id}`).set({
      followerId: follower.id,
      followingId: followedPerson.id,
      createdAt: new Date(TEST_DOCUMENTS_TIME),
    }),
    firestore.doc(`users/${follower.id}`).update({ followingCount: 1 }),
    firestore.doc(`users/${followedPerson.id}`).update({ followersCount: 1 }),
  ]);
};

export const blockAsTestPerson = async (blockerId: string, blockedId: string): Promise<void> => {
  await getEmulatorFirestore()
    .doc(`blocks/${blockerId}_${blockedId}`)
    .set({ blockerId, blockedId, createdAt: new Date() });
};

/** Deletes the person and everything they own, or that points at them. */
export const deleteTestPerson = async ({ id }: TestPerson): Promise<void> => {
  const firestore = getEmulatorFirestore();
  const ownDocuments = await Promise.all([
    firestore.collection('posts').where('userId', '==', id).get(),
    firestore.collection('journeys').where('userId', '==', id).get(),
    firestore.collection('follows').where('followerId', '==', id).get(),
    firestore.collection('follows').where('followingId', '==', id).get(),
    firestore.collection('blocks').where('blockerId', '==', id).get(),
    firestore.collection('blocks').where('blockedId', '==', id).get(),
  ]);

  await Promise.all(
    ownDocuments
      .flatMap(({ docs }) => docs)
      .map((document) => firestore.recursiveDelete(document.ref)),
  );
  await firestore.recursiveDelete(firestore.doc(`users/${id}`));
  await getEmulatorAuth().deleteUser(id);
};
