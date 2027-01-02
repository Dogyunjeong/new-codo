import { COMMUNITY_IDS } from '@base/shared-types';
import {
  deleteField,
  doc,
  setDoc,
  updateDoc,
  writeBatch,
  type DocumentData,
} from 'firebase/firestore';
import { describe, it } from 'vitest';
import { patchAsAdmin } from '../support/adminAccess.mts';
import type { SignedInFirebase } from '../support/signedInFirebase.mts';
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

const UNKNOWN_COMMUNITIES = ['cooking', 'Game', '', 42, true, ['game'], { id: 'game' }];

const without = (document: StoredDocument, field: string): StoredDocument => {
  const { [field]: _removed, ...rest } = document;
  return rest as StoredDocument;
};

const writeJourney = (owner: SignedInFirebase, journey: StoredDocument): Promise<void> =>
  setDoc(doc(owner.db, 'journeys', journey.id), journey);

const createJourneyWithPost = async (owner: SignedInFirebase, journeyFields: DocumentData = {}) => {
  const journey = await createJourney(owner, journeyFields);
  const post = newPost(owner, journey);
  await writePost(owner, post);
  return {
    ownJourney: doc(owner.db, 'journeys', journey.id),
    ownPost: doc(owner.db, 'posts', post.id),
  };
};

describe.concurrent('the community of a journey', () => {
  it('is a known one or none when the journey is new', async () => {
    const owner = await signInMember('owner');

    await Promise.all(
      [...COMMUNITY_IDS, null].map((community) =>
        expectAllowed(writeJourney(owner, newJourney(owner, { community }))),
      ),
    );
    await expectAllowed(writeJourney(owner, without(newJourney(owner), 'community')));
    await Promise.all(
      UNKNOWN_COMMUNITIES.map((community) =>
        expectRefused(writeJourney(owner, newJourney(owner, { community }))),
      ),
    );
  });

  it('can be changed and cleared by the owner, but not to an unknown one', async () => {
    const [owner, visitor] = await Promise.all([signInMember('owner'), signInMember('visitor')]);
    const journey = await createJourney(owner, { community: 'game' });
    const ownJourney = doc(owner.db, 'journeys', journey.id);

    await Promise.all(
      UNKNOWN_COMMUNITIES.map((community) => expectRefused(updateDoc(ownJourney, { community }))),
    );
    await expectRefused(
      updateDoc(doc(visitor.db, 'journeys', journey.id), { community: 'language-learning' }),
    );
    await expectAllowed(updateDoc(ownJourney, { community: 'language-learning' }));
    await expectAllowed(updateDoc(ownJourney, { community: null }));
    await expectAllowed(updateDoc(ownJourney, { community: 'game' }));
    await expectAllowed(updateDoc(ownJourney, { community: deleteField() }));
  });

  it('can be missing on an old journey, which stays editable and can join one', async () => {
    const owner = await signInMember('owner');
    const journey = without(newJourney(owner), 'community');
    await writeJourney(owner, journey);
    const ownJourney = doc(owner.db, 'journeys', journey.id);

    await expectAllowed(updateDoc(ownJourney, { description: 'Every day' }));
    await expectAllowed(updateDoc(ownJourney, { community: 'game' }));
  });

  it('does not get in the way of other edits when these rules do not know it', async () => {
    const owner = await signInMember('owner');
    const journey = await createJourney(owner);
    const ownJourney = doc(owner.db, 'journeys', journey.id);
    await patchAsAdmin(`journeys/${journey.id}`, { community: 'cooking' });

    await expectAllowed(updateDoc(ownJourney, { description: 'Every day' }));
    await expectRefused(updateDoc(ownJourney, { community: 'gardening' }));
    await expectAllowed(updateDoc(ownJourney, { community: null }));
  });
});

describe.concurrent('the community in a new post', () => {
  it('is the one of its journey', async () => {
    const author = await signInMember('author');
    const journey = await createJourney(author, { community: 'game' });
    const post = newPost(author, journey);

    await Promise.all(
      ['language-learning', 'cooking', null].map((journeyCommunity) =>
        expectRefused(writePost(author, { ...newPost(author, journey), journeyCommunity })),
      ),
    );
    await expectRefused(writePost(author, without(post, 'journeyCommunity')));
    await expectAllowed(writePost(author, post));
  });

  it('can be null or missing, on either side, when the journey is in none', async () => {
    const author = await signInMember('author');
    const journey = await createJourney(author);
    const oldJourney = without(newJourney(author), 'community');
    await writeJourney(author, oldJourney);

    await Promise.all(
      [journey, oldJourney].flatMap((ownJourney) => {
        const createNewPost = () => newPost(author, ownJourney, { journeyCommunity: null });
        return [
          expectAllowed(writePost(author, createNewPost())),
          expectAllowed(writePost(author, without(createNewPost(), 'journeyCommunity'))),
          expectRefused(writePost(author, { ...createNewPost(), journeyCommunity: 'game' })),
        ];
      }),
    );
  });
});

describe.concurrent('the community in a stored post', () => {
  it('cannot be changed, cleared or removed by itself', async () => {
    const owner = await signInMember('owner');
    const { ownPost } = await createJourneyWithPost(owner, { community: 'game' });

    await expectRefused(updateDoc(ownPost, { journeyCommunity: 'language-learning' }));
    await expectRefused(updateDoc(ownPost, { journeyCommunity: null }));
    await expectRefused(updateDoc(ownPost, { journeyCommunity: deleteField() }));
    await expectAllowed(updateDoc(ownPost, { content: 'Edited' }));
  });

  it('follows its journey to another community and out of it', async () => {
    const owner = await signInMember('owner');
    const { ownJourney, ownPost } = await createJourneyWithPost(owner, { community: 'game' });
    const moveTo = (community: string | null, journeyCommunity = community) => {
      const batch = writeBatch(owner.db);
      batch.update(ownJourney, { community });
      batch.update(ownPost, { journeyCommunity });
      return batch.commit();
    };

    await expectRefused(moveTo('language-learning', null));
    await expectAllowed(moveTo('language-learning'));
    await expectRefused(moveTo(null, 'game'));
    await expectAllowed(moveTo(null));
  });

  it('comes from the journey that the post moves to', async () => {
    const owner = await signInMember('owner');
    const { ownPost } = await createJourneyWithPost(owner);
    const { id: journeyId } = await createJourney(owner, { community: 'game' });

    await expectRefused(updateDoc(ownPost, { journeyId }));
    await expectAllowed(updateDoc(ownPost, { journeyId, journeyCommunity: 'game' }));
  });

  it('can be missing on an old post, which stays editable and follows its journey', async () => {
    const owner = await signInMember('owner');
    const { ownJourney, ownPost } = await createJourneyWithPost(owner);
    await patchAsAdmin(ownJourney.path, { community: null });
    await patchAsAdmin(ownPost.path, { journeyCommunity: null });
    const changeBoth = (journeyChanges: DocumentData, postChanges: DocumentData) => {
      const batch = writeBatch(owner.db);
      batch.update(ownJourney, journeyChanges);
      batch.update(ownPost, postChanges);
      return batch.commit();
    };

    await expectAllowed(updateDoc(ownPost, { content: 'Edited' }));
    await expectAllowed(changeBoth({ title: 'Renamed' }, { journeyTitle: 'Renamed' }));
    await expectRefused(updateDoc(ownPost, { journeyCommunity: 'game' }));
    await expectAllowed(changeBoth({ community: 'game' }, { journeyCommunity: 'game' }));
  });
});
