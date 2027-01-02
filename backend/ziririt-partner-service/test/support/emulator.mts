import { randomUUID } from 'node:crypto';
import { FieldValue, type Firestore } from 'firebase-admin/firestore';
import type {
  ProgressPost,
  StoredUser,
} from '../../../../packages/shared-api-controllers/src/firestore/types.mts';
import { connectToFirestore } from '../../src/firestoreAccess.mts';
import { toUserId } from '../../src/ids.mts';
import type { PartnerContext } from '../../src/partnerContext.mts';

let testDb: Firestore | undefined;

/**
 * A database of its own for each test file, empty at first. Projects that start with "demo-"
 * exist only in emulators.
 */
export const getTestDb = (): Firestore => {
  testDb ??= connectToFirestore(`demo-partner-${randomUUID()}`);
  return testDb;
};

/** Somebody who is logged in to Woojoolearn and has nothing stored in Ziririt yet. */
export const createLearner = (): PartnerContext => ({
  db: getTestDb(),
  learner: { userId: toUserId('woojoolearn', randomUUID()), source: 'woojoolearn' },
});

const storeUser = async (id: string, overrides: Partial<StoredUser> = {}): Promise<StoredUser> => {
  const db = getTestDb();
  const now = new Date();
  const username = `user_${randomUUID().replaceAll('-', '').slice(0, 20)}`;
  const user: StoredUser = {
    id,
    username,
    isUsernameChosen: false,
    displayName: `Name of ${username}`,
    displayNameLower: `name of ${username}`,
    interests: [],
    isPrivate: false,
    followersCount: 0,
    followingCount: 0,
    journeysCount: 0,
    stepsCount: 0,
    createdAt: now,
    updatedAt: now,
    ...overrides,
  };

  await db
    .batch()
    .set(db.collection('users').doc(id), user)
    .set(db.collection('usernames').doc(user.username), { userId: id, createdAt: now })
    .commit();

  return user;
};

/** Somebody who signed up in Ziririt itself. */
export const createZiriritUser = (overrides: Partial<StoredUser> = {}): Promise<StoredUser> =>
  storeUser(randomUUID().replaceAll('-', '').slice(0, 28), overrides);

/**
 * A public post from Woojoolearn, in a journey of its own unless one is given. Its journey and
 * its author count it. The author gets a profile when there is none yet.
 */
export const createPost = async (overrides: Partial<ProgressPost> = {}): Promise<ProgressPost> => {
  const db = getTestDb();
  const now = new Date();
  const post: ProgressPost = {
    id: randomUUID(),
    userId: createLearner().learner.userId,
    journeyId: randomUUID(),
    journeyTitle: 'Learning Korean',
    journeyCategory: 'learning',
    journeyCommunity: 'language-learning',
    content: 'Finished my first book in Korean',
    mediaFiles: [],
    hashtags: [],
    moment: null,
    isMilestone: true,
    isPrivate: false,
    isStepPrivate: false,
    source: 'woojoolearn',
    learningLanguage: 'ko',
    likesCount: 0,
    commentsCount: 0,
    happenedAt: now,
    createdAt: now,
    updatedAt: now,
    ...overrides,
  };
  const userRef = db.collection('users').doc(post.userId);
  const journeyRef = db.collection('journeys').doc(post.journeyId);
  const [user, journey] = await db.getAll(userRef, journeyRef);

  if (!user.exists) {
    await storeUser(post.userId);
  }

  const counted = FieldValue.increment(post.isStepPrivate ? 0 : 1);
  const newJourney = {
    id: post.journeyId,
    userId: post.userId,
    title: post.journeyTitle,
    titleLower: post.journeyTitle.toLowerCase(),
    category: post.journeyCategory,
    community: post.journeyCommunity,
    isPrivate: false,
    lastStepAt: null,
    createdAt: now,
  };

  await db
    .batch()
    .set(db.collection('posts').doc(post.id), post)
    .set(
      journeyRef,
      {
        ...(!journey.exists && newJourney),
        stepsCount: counted,
        ...(!post.isStepPrivate && { lastStepAt: post.happenedAt }),
        updatedAt: now,
      },
      { merge: true },
    )
    .update(userRef, {
      stepsCount: counted,
      journeysCount: FieldValue.increment(journey.exists ? 0 : 1),
    })
    .commit();

  return post;
};
