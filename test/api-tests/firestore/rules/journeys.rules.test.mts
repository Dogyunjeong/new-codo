import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  increment,
  limit,
  orderBy,
  query,
  setDoc,
  updateDoc,
  where,
  writeBatch,
} from 'firebase/firestore';
import { describe, expect, it } from 'vitest';
import { patchAsAdmin } from '../support/adminAccess.mts';
import {
  createJourney,
  expectAllowed,
  expectRefused,
  newJourney,
  newPost,
  signInMember,
  writePost,
  type StoredDocument,
} from './rulesFixtures.mts';
import type { SignedInFirebase } from '../support/signedInFirebase.mts';

// Together with the journey this is the largest batch the app writes.
const POSTS_IN_FULL_BATCH = 399;

const createFullJourney = async (
  owner: SignedInFirebase,
): Promise<{ journey: StoredDocument; postIds: string[] }> => {
  const journey = await createJourney(owner);
  const posts = Array.from({ length: POSTS_IN_FULL_BATCH }, () => newPost(owner, journey));
  const batch = writeBatch(owner.db);
  posts.forEach((post) => batch.set(doc(owner.db, 'posts', post.id), post));
  await batch.commit();
  return { journey, postIds: posts.map((post) => post.id) };
};

const updatePosts = (owner: SignedInFirebase, postIds: string[], changes: Record<string, unknown>) => {
  const batch = writeBatch(owner.db);
  postIds.forEach((postId) => batch.update(doc(owner.db, 'posts', postId), changes));
  return batch;
};

describe.concurrent('journeys', () => {
  it('shows a public journey to everyone and a private one only to its owner', async () => {
    const [owner, visitor] = await Promise.all([signInMember('owner'), signInMember('visitor')]);
    const [publicJourney, privateJourney] = await Promise.all([
      createJourney(owner),
      createJourney(owner, { isPrivate: true }),
    ]);

    await expectAllowed(getDoc(doc(visitor.db, 'journeys', publicJourney.id)));
    await expectAllowed(getDoc(doc(owner.db, 'journeys', privateJourney.id)));
    await expectRefused(getDoc(doc(visitor.db, 'journeys', privateJourney.id)));
  });

  it('reports a missing journey as not found', async () => {
    const visitor = await signInMember('visitor');
    const snapshot = await getDoc(doc(visitor.db, 'journeys', `missing-${visitor.uid}`));

    expect(snapshot.exists()).toBe(false);
  });

  it('allows the queries of the app and refuses ones that could reach private journeys', async () => {
    const [owner, visitor] = await Promise.all([signInMember('owner'), signInMember('visitor')]);
    await createJourney(owner, { isPrivate: true });
    const journeys = collection(visitor.db, 'journeys');
    const isPublic = where('isPrivate', '==', false);
    const newestFirst = orderBy('createdAt', 'desc');

    await expectAllowed(getDocs(query(journeys, isPublic, where('userId', '==', owner.uid), newestFirst)));
    await expectAllowed(getDocs(query(journeys, isPublic, orderBy('lastStepAt', 'desc'), limit(5))));
    await expectAllowed(
      getDocs(
        query(
          journeys,
          isPublic,
          where('titleLower', '>=', 'learn'),
          where('titleLower', '<=', 'learn\uf8ff'),
          limit(5),
        ),
      ),
    );
    await expectAllowed(
      getDocs(query(collection(owner.db, 'journeys'), where('userId', '==', owner.uid), newestFirst)),
    );
    await expectRefused(getDocs(journeys));
    await expectRefused(getDocs(query(journeys, where('userId', '==', owner.uid), newestFirst)));
    await expectRefused(getDocs(query(journeys, where('isPrivate', '==', true))));
  });

  it('refuses a new journey for someone else, with steps already counted, or without a privacy choice', async () => {
    const [owner, visitor] = await Promise.all([signInMember('owner'), signInMember('visitor')]);
    const createAsOwner = (journey: StoredDocument) => setDoc(doc(owner.db, 'journeys', journey.id), journey);

    await expectRefused(createAsOwner(newJourney(owner, { userId: visitor.uid })));
    await expectRefused(createAsOwner(newJourney(owner, { stepsCount: 5 })));
    await expectRefused(createAsOwner(newJourney(owner, { isPrivate: 'no' })));
    await expectAllowed(createAsOwner(newJourney(owner)));
  });

  it('lets only the owner edit or delete a journey, and never give it away', async () => {
    const [owner, visitor] = await Promise.all([signInMember('owner'), signInMember('visitor')]);
    const journey = await createJourney(owner);
    const ownJourney = doc(owner.db, 'journeys', journey.id);
    const foreignJourney = doc(visitor.db, 'journeys', journey.id);

    await expectAllowed(updateDoc(ownJourney, { description: 'Every day' }));
    await expectRefused(updateDoc(ownJourney, { userId: visitor.uid }));
    await expectRefused(updateDoc(foreignJourney, { description: 'Hacked' }));
    await expectRefused(updateDoc(foreignJourney, { stepsCount: increment(1) }));
    await expectRefused(deleteDoc(foreignJourney));
    await expectAllowed(deleteDoc(ownJourney));
  });

  it('lets stepsCount rise by one, fall freely, and never pass 0', async () => {
    const owner = await signInMember('owner');
    const journey = await createJourney(owner);
    const ownJourney = doc(owner.db, 'journeys', journey.id);

    await expectRefused(updateDoc(ownJourney, { stepsCount: increment(2) }));
    await expectAllowed(updateDoc(ownJourney, { stepsCount: increment(1), lastStepAt: new Date() }));
    await expectAllowed(updateDoc(ownJourney, { stepsCount: increment(-1), lastStepAt: null }));
    await expectRefused(updateDoc(ownJourney, { stepsCount: increment(-1) }));
  });
});

describe.concurrent('journey changes copied to its posts', () => {
  it('can rename a public journey together with its posts, but not the posts alone', async () => {
    const owner = await signInMember('owner');
    const journey = await createJourney(owner);
    const post = newPost(owner, journey);
    await writePost(owner, post);

    await expectRefused(updatePosts(owner, [post.id], { journeyTitle: 'Other title' }).commit());

    const renaming = updatePosts(owner, [post.id], { journeyTitle: 'Other title' });
    renaming.update(doc(owner.db, 'journeys', journey.id), { title: 'Other title' });
    await expectAllowed(renaming.commit());
  });
});

describe.concurrent('journeys from before categories', () => {
  it('can be renamed and published with posts that have no category either', async () => {
    const owner = await signInMember('owner');
    const journey = await createJourney(owner, { isPrivate: true });
    const post = newPost(owner, journey);
    await writePost(owner, post);
    await patchAsAdmin(`journeys/${journey.id}`, { category: null });
    await patchAsAdmin(`posts/${post.id}`, { journeyCategory: null, isPrivate: null });

    const publishing = updatePosts(owner, [post.id], { journeyTitle: 'New title', isPrivate: false });
    publishing.update(doc(owner.db, 'journeys', journey.id), { title: 'New title', isPrivate: false });
    await expectAllowed(publishing.commit());
  });
});

// Not concurrent: a full batch keeps the emulator busy.
describe('journey changes copied to a full batch of posts', () => {
  it('can hide the posts before the journey, and publish them only with it', async () => {
    const [owner, visitor] = await Promise.all([signInMember('owner'), signInMember('visitor')]);
    const { journey, postIds } = await createFullJourney(owner);
    const ownJourney = doc(owner.db, 'journeys', journey.id);
    const visiblePost = doc(visitor.db, 'posts', postIds[0]);
    const hidden = {
      journeyTitle: 'Secret',
      journeyCategory: 'healing',
      journeyCommunity: 'game',
      isPrivate: true,
      updatedAt: new Date(),
    };
    const published = {
      ...hidden,
      journeyTitle: 'Open now',
      journeyCommunity: 'language-learning',
      isPrivate: false,
    };

    await expectAllowed(getDoc(visiblePost));
    await expectAllowed(updatePosts(owner, postIds, hidden).commit());
    await expectAllowed(
      updateDoc(ownJourney, {
        title: 'Secret',
        category: 'healing',
        community: 'game',
        isPrivate: true,
      }),
    );
    await expectRefused(getDoc(visiblePost));

    await expectRefused(updatePosts(owner, postIds.slice(0, 1), published).commit());
    const publishing = updatePosts(owner, postIds, published);
    publishing.update(ownJourney, {
      title: 'Open now',
      community: 'language-learning',
      isPrivate: false,
    });
    await expectAllowed(publishing.commit());
    await expectAllowed(getDoc(visiblePost));
  });

  it('can rename a public journey and change its community together with them', async () => {
    const owner = await signInMember('owner');
    const { journey, postIds } = await createFullJourney(owner);
    const copies = {
      journeyTitle: 'Renamed',
      journeyCategory: 'learning',
      journeyCommunity: 'language-learning',
      isPrivate: false,
      updatedAt: new Date(),
    };
    const renaming = updatePosts(owner, postIds, copies);
    renaming.update(doc(owner.db, 'journeys', journey.id), {
      title: 'Renamed',
      category: 'learning',
      community: 'language-learning',
    });

    await expectRefused(updatePosts(owner, postIds, copies).commit());
    await expectAllowed(renaming.commit());
  });
});
