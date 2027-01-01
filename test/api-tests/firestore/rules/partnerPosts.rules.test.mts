import {
  collection,
  deleteDoc,
  deleteField,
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
  type DocumentData,
} from 'firebase/firestore';
import { describe, expect, it } from 'vitest';
import { patchAsAdmin, withAdminAccess } from '../support/adminAccess.mts';
import {
  addComment,
  createJourney,
  createPost,
  deleteComment,
  expectAllowed,
  expectRefused,
  followMember,
  inspirationFrom,
  likePost,
  newJourney,
  newLike,
  newPost,
  newProfile,
  saveStep,
  signInMember,
  unfollowMember,
  unlikePost,
  writeBlock,
  writePost,
  writeReport,
  type StoredDocument,
} from './rulesFixtures.mts';

type Member = Awaited<ReturnType<typeof signInMember>>;

const partnerFields = { source: 'woojoolearn', learningLanguage: 'ko' };

/** A learner of the partner app with a journey and a post, as the partner server writes them. */
const storePartnerPost = async (reader: Member): Promise<StoredDocument> => {
  const learner = { ...reader, uid: `wjl_${reader.uid}` };
  const journey = newJourney(learner, { stepsCount: 1 });
  const post = newPost(learner, journey, partnerFields);

  await withAdminAccess(async ({ db }) => {
    await db.doc(`users/${learner.uid}`).set(newProfile(learner.uid, { stepsCount: 1 }));
    await db.doc(`journeys/${journey.id}`).set(journey);
    await db.doc(`posts/${post.id}`).set(post);
  });

  return post;
};

describe.concurrent('the mark of a partner app on a post', () => {
  it('cannot be faked on a new post', async () => {
    const author = await signInMember('author');
    const journey = await createJourney(author);
    const fakedFields = [
      { source: 'woojoolearn' },
      { source: 'another-app' },
      { source: null },
      { learningLanguage: 'ko' },
      { partnerKind: 'streak' },
      { partnerData: { days: 7 } },
      partnerFields,
    ];

    await Promise.all(
      fakedFields.map((fields) =>
        expectRefused(writePost(author, newPost(author, journey, fields))),
      ),
    );
    // The same post without them is fine.
    await expectAllowed(writePost(author, newPost(author, journey)));
  });

  it('has journey and post ids that no app can take first', async () => {
    const author = await signInMember('author');
    const journey = await createJourney(author);
    const takenId = `wjl_${journey.id}`;

    await expectRefused(
      setDoc(doc(author.db, 'journeys', takenId), newJourney(author, { id: takenId })),
    );
    await expectRefused(
      setDoc(doc(author.db, 'posts', takenId), newPost(author, journey, { id: takenId })),
    );
    // The same with an id of its own is fine.
    const freeId = `own_${journey.id}`;
    await expectAllowed(
      setDoc(doc(author.db, 'journeys', freeId), newJourney(author, { id: freeId })),
    );
  });

  it('cannot be added to an own post, which stays editable without it', async () => {
    const author = await signInMember('author');
    const post = await createPost(author);
    const ownPost = doc(author.db, 'posts', post.id);

    await expectRefused(updateDoc(ownPost, { source: 'woojoolearn' }));
    await expectRefused(updateDoc(ownPost, { learningLanguage: 'ko' }));
    await expectRefused(updateDoc(ownPost, { partnerKind: 'streak' }));
    await expectRefused(updateDoc(ownPost, { partnerData: { days: 7 } }));
    await expectRefused(updateDoc(ownPost, { content: 'Edited', ...partnerFields }));
    await expectRefused(setDoc(ownPost, { ...post, ...partnerFields }));
    await expectAllowed(updateDoc(ownPost, { content: 'Edited' }));
  });

  it('cannot be added by deleting a post and writing it again', async () => {
    const author = await signInMember('author');
    const post = await createPost(author);
    const ownPost = doc(author.db, 'posts', post.id);
    const batch = writeBatch(author.db);
    batch.delete(ownPost);
    batch.set(ownPost, { ...post, ...partnerFields });

    await expectRefused(batch.commit());
  });

  it('cannot be changed or removed, not even by the owner of the post', async () => {
    const author = await signInMember('author');
    const post = await createPost(author);
    const ownPost = doc(author.db, 'posts', post.id);
    await patchAsAdmin(`posts/${post.id}`, partnerFields);

    await expectRefused(updateDoc(ownPost, { source: 'another-app' }));
    await expectRefused(updateDoc(ownPost, { source: deleteField() }));
    await expectRefused(updateDoc(ownPost, { learningLanguage: 'fr' }));
    await expectRefused(updateDoc(ownPost, { learningLanguage: deleteField() }));
    await expectRefused(setDoc(ownPost, post));
    await expectRefused(updateDoc(ownPost, { isPrivate: true, source: deleteField() }));
    await expectAllowed(updateDoc(ownPost, { content: 'Edited', ...partnerFields }));
  });

  it('cannot be slipped in by a reader with a like, a comment or the removal of a quote', async () => {
    const [author, reader] = await Promise.all([signInMember('author'), signInMember('reader')]);
    const quotedPost = await createPost(reader);
    const post = await createPost(author, inspirationFrom(reader, quotedPost.id));
    const readPost = doc(reader.db, 'posts', post.id);
    const likeWith = (fields: DocumentData) => {
      const batch = writeBatch(reader.db);
      batch.set(
        doc(reader.db, 'posts', post.id, 'likes', reader.uid),
        newLike(reader.uid, post.id),
      );
      batch.update(readPost, { likesCount: increment(1), ...fields });
      return batch.commit();
    };

    await expectRefused(updateDoc(readPost, partnerFields));
    await expectRefused(likeWith(partnerFields));
    await expectRefused(updateDoc(readPost, { commentsCount: increment(1), ...partnerFields }));
    await expectRefused(updateDoc(readPost, { inspiredBy: deleteField(), ...partnerFields }));
    await expectAllowed(likeWith({}));
    await expectAllowed(updateDoc(readPost, { inspiredBy: deleteField() }));
  });
});

describe.concurrent('a post from a partner app', () => {
  it('can be read, liked, commented, saved, quoted and reported like any other', async () => {
    const reader = await signInMember('reader');
    const post = await storePartnerPost(reader);
    const storedPost = doc(reader.db, 'posts', post.id);

    await expectAllowed(getDoc(storedPost));
    await expectAllowed(likePost(reader, post.id));
    await expectAllowed(unlikePost(reader, post.id));
    await expectAllowed(likePost(reader, post.id));
    const comment = await addComment(reader, post.id);
    await expectAllowed(deleteComment(reader, post.id, comment.id));
    await expectAllowed(saveStep(reader, post.id));
    await expectAllowed(
      createPost(reader, inspirationFrom({ ...reader, uid: post.userId }, post.id)),
    );
    await expectAllowed(writeReport(reader, post));

    expect((await getDoc(storedPost)).data()).toMatchObject({
      ...partnerFields,
      likesCount: 1,
      commentsCount: 0,
    });
  });

  it('can be listed by its app, and only the public ones', async () => {
    const reader = await signInMember('reader');
    await storePartnerPost(reader);
    const posts = collection(reader.db, 'posts');
    const isFromPartner = where('source', '==', 'woojoolearn');
    const newestFirst = [orderBy('createdAt', 'desc'), limit(5)];

    await expectAllowed(
      getDocs(query(posts, isFromPartner, where('isPrivate', '==', false), ...newestFirst)),
    );
    await expectRefused(getDocs(query(posts, isFromPartner, ...newestFirst)));
  });

  it('cannot be edited or deleted by a reader, nor can its journey', async () => {
    const reader = await signInMember('reader');
    const post = await storePartnerPost(reader);
    const storedJourney = doc(reader.db, 'journeys', post.journeyId);

    await expectRefused(updateDoc(doc(reader.db, 'posts', post.id), { content: 'Hacked' }));
    await expectRefused(deleteDoc(doc(reader.db, 'posts', post.id)));
    await expectRefused(updateDoc(storedJourney, { title: 'Hacked' }));
    await expectRefused(deleteDoc(storedJourney));
  });
});

describe.concurrent('the author of a post from a partner app', () => {
  it('can be followed, unfollowed and blocked', async () => {
    const reader = await signInMember('reader');
    const { id: postId, userId: learnerId } = await storePartnerPost(reader);

    await expectAllowed(followMember(reader, learnerId));
    await expectAllowed(unfollowMember(reader, learnerId));
    await expectAllowed(writeBlock(reader, learnerId));
    await expectRefused(followMember(reader, learnerId));
    await expectRefused(likePost(reader, postId));
  });

  it('cannot be made up or changed by anyone', async () => {
    const reader = await signInMember('reader');
    const { userId: learnerId } = await storePartnerPost(reader);
    const storedLearner = doc(reader.db, 'users', learnerId);
    const newLearnerId = `wjl_new_${reader.uid}`;
    const newUsername = `new_${reader.uid.toLowerCase().slice(0, 20)}`;
    const createLearner = (usernameOwnerId: string) => {
      const batch = writeBatch(reader.db);
      batch.set(
        doc(reader.db, 'users', newLearnerId),
        newProfile(newLearnerId, { username: newUsername }),
      );
      batch.set(doc(reader.db, 'usernames', newUsername), {
        userId: usernameOwnerId,
        createdAt: new Date(),
      });
      return batch.commit();
    };

    await expectRefused(createLearner(newLearnerId));
    await expectRefused(createLearner(reader.uid));
    await expectRefused(setDoc(doc(reader.db, 'users', newLearnerId), newProfile(newLearnerId)));
    await expectRefused(updateDoc(storedLearner, { displayName: 'Hacked' }));
    await expectRefused(updateDoc(storedLearner, { followersCount: increment(1) }));
    await expectRefused(updateDoc(storedLearner, { stepsCount: 0 }));
    await expectRefused(deleteDoc(storedLearner));
    await expectRefused(
      setDoc(doc(reader.db, 'users', learnerId, 'private', 'account'), { email: 'a@example.com' }),
    );
    await expectRefused(getDoc(doc(reader.db, 'users', learnerId, 'private', 'account')));
  });
});

describe.concurrent('the deletion notes of the partner server', () => {
  it('are closed to every app', async () => {
    const member = await signInMember('member');
    const ownNote = doc(member.db, 'partnerDeletions', member.uid);
    const notePart = doc(ownNote, 'parts', 'first');
    await withAdminAccess(async ({ db }) => {
      await db.doc(ownNote.path).set({ userId: member.uid });
      await db.doc(notePart.path).set({ userId: member.uid });
    });

    await Promise.all(
      [ownNote, notePart].flatMap((note) => [
        expectRefused(getDoc(note)),
        expectRefused(setDoc(note, { userId: member.uid })),
        expectRefused(updateDoc(note, { userId: member.uid })),
        expectRefused(deleteDoc(note)),
      ]),
    );
    await expectRefused(getDocs(collection(member.db, 'partnerDeletions')));
    await expectRefused(setDoc(doc(member.db, 'partnerDeletions', `new-${member.uid}`), {}));
  });
});
