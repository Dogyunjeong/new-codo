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
  startAfter,
  updateDoc,
  where,
  writeBatch,
  type QueryConstraint,
} from 'firebase/firestore';
import { describe, expect, it } from 'vitest';
import { patchAsAdmin } from '../support/adminAccess.mts';
import {
  createJourney,
  createPost,
  expectAllowed,
  expectRefused,
  newPost,
  signInMember,
  writePost,
} from './rulesFixtures.mts';

describe.concurrent('reading posts', () => {
  it('shows a public post to everyone and a private one only to its owner', async () => {
    const [owner, visitor] = await Promise.all([signInMember('owner'), signInMember('visitor')]);
    const [publicPost, privatePost] = await Promise.all([
      createPost(owner),
      createPost(owner, { isPrivate: true }),
    ]);

    await expectAllowed(getDoc(doc(visitor.db, 'posts', publicPost.id)));
    await expectAllowed(getDoc(doc(owner.db, 'posts', privatePost.id)));
    await expectRefused(getDoc(doc(visitor.db, 'posts', privatePost.id)));
  });

  it('treats an old post without isPrivate as private, and leaves it editable', async () => {
    const [owner, visitor] = await Promise.all([signInMember('owner'), signInMember('visitor')]);
    const post = await createPost(owner);
    await patchAsAdmin(`posts/${post.id}`, {
      isPrivate: null,
      isStepPrivate: null,
      happenedAt: null,
      content: 'x'.repeat(600),
    });

    await expectRefused(getDoc(doc(visitor.db, 'posts', post.id)));
    await expectAllowed(getDoc(doc(owner.db, 'posts', post.id)));
    await expectAllowed(updateDoc(doc(owner.db, 'posts', post.id), { isMilestone: true }));
    await expectAllowed(updateDoc(doc(owner.db, 'posts', post.id), { isPrivate: false }));
    await expectAllowed(getDoc(doc(visitor.db, 'posts', post.id)));
  });

  it('reports a missing post as not found', async () => {
    const visitor = await signInMember('visitor');
    const snapshot = await getDoc(doc(visitor.db, 'posts', `missing-${visitor.uid}`));

    expect(snapshot.exists()).toBe(false);
  });

  it('allows every query of the app', async () => {
    const [owner, visitor] = await Promise.all([signInMember('owner'), signInMember('visitor')]);
    const post = await createPost(owner, { hashtags: ['#ink'] });
    const isPublic = where('isPrivate', '==', false);
    const isMine = where('userId', '==', owner.uid);
    const isInJourney = where('journeyId', '==', post.journeyId);
    const newestFirst = [orderBy('createdAt', 'desc'), orderBy('__name__', 'desc'), limit(5)];
    const firstStepFirst = [orderBy('happenedAt', 'asc'), orderBy('createdAt', 'asc'), limit(5)];
    const latestStepFirst = [orderBy('happenedAt', 'desc'), orderBy('createdAt', 'desc'), limit(5)];
    const runAs = (db: typeof owner.db, constraints: QueryConstraint[]) =>
      expectAllowed(getDocs(query(collection(db, 'posts'), ...constraints)));

    await runAs(visitor.db, [isPublic, ...newestFirst]);
    await runAs(visitor.db, [isPublic, ...newestFirst, startAfter(new Date(), post.id)]);
    await runAs(visitor.db, [isPublic, where('journeyCategory', '==', 'creativity'), ...newestFirst]);
    await runAs(visitor.db, [isPublic, where('journeyCommunity', '==', 'game'), ...newestFirst]);
    await runAs(visitor.db, [isPublic, where('userId', 'in', [owner.uid, visitor.uid]), ...newestFirst]);
    await runAs(visitor.db, [isPublic, isMine, ...newestFirst]);
    await runAs(visitor.db, [isPublic, isInJourney, ...newestFirst]);
    await runAs(visitor.db, [isPublic, isInJourney, ...firstStepFirst]);
    await runAs(visitor.db, [isPublic, isInJourney, ...latestStepFirst, startAfter(new Date(), new Date())]);
    await runAs(visitor.db, [isPublic, where('inspiredFromPostId', '==', post.id), ...newestFirst]);
    await runAs(visitor.db, [isPublic, where('inspiredBy.authorId', '==', visitor.uid), ...newestFirst]);
    await runAs(visitor.db, [isPublic, where('hashtags', 'array-contains', '#ink'), ...newestFirst]);
    await runAs(visitor.db, [isPublic, orderBy('likesCount', 'desc'), orderBy('createdAt', 'desc'), limit(5)]);
    await runAs(owner.db, [isMine, ...newestFirst]);
    await runAs(owner.db, [isMine, isInJourney, ...newestFirst]);
    await runAs(owner.db, [isMine, isInJourney, ...firstStepFirst]);
    await runAs(owner.db, [isMine, isInJourney, ...latestStepFirst, startAfter(new Date(), new Date())]);
    await runAs(owner.db, [isMine, where('isStepPrivate', '==', true)]);
    await runAs(owner.db, [isMine, ...latestStepFirst]);
    await runAs(owner.db, [isMine, isInJourney]);
    await runAs(owner.db, [isMine, isInJourney, isPublic]);
    await runAs(owner.db, [isMine, where('inspiredFromPostId', '>', '')]);
  });

  it('refuses queries that could reach private posts of other people', async () => {
    const [owner, visitor] = await Promise.all([signInMember('owner'), signInMember('visitor')]);
    const post = await createPost(owner, { isPrivate: true });
    const posts = collection(visitor.db, 'posts');

    await expectRefused(getDocs(posts));
    await expectRefused(getDocs(query(posts, orderBy('createdAt', 'desc'), limit(5))));
    await expectRefused(getDocs(query(posts, where('userId', '==', owner.uid))));
    await expectRefused(getDocs(query(posts, where('journeyId', '==', post.journeyId))));
    await expectRefused(getDocs(query(posts, where('isPrivate', '==', true))));
  });
});

describe.concurrent('creating posts', () => {
  it('allows the step, its journey and the profile count in one write', async () => {
    const author = await signInMember('author');
    const journey = await createJourney(author);
    const post = newPost(author, journey, { moment: 'up', linkUrl: 'https://example.com/a?b=1' });
    const batch = writeBatch(author.db);
    batch.set(doc(author.db, 'posts', post.id), post);
    batch.update(doc(author.db, 'journeys', journey.id), { stepsCount: increment(1), lastStepAt: new Date() });
    batch.update(doc(author.db, 'users', author.uid), { stepsCount: increment(1) });

    await expectAllowed(batch.commit());
  });

  it('accepts 500 characters and a journey without a category as "other"', async () => {
    const author = await signInMember('author');
    const journey = await createJourney(author);
    await patchAsAdmin(`journeys/${journey.id}`, { category: null });

    await expectAllowed(writePost(author, newPost(author, journey, { journeyCategory: 'other', content: 'x'.repeat(500) })));
  });

  it('refuses forged or invalid fields', async () => {
    const [author, stranger] = await Promise.all([signInMember('author'), signInMember('stranger')]);
    const [publicJourney, privateJourney] = await Promise.all([
      createJourney(author),
      createJourney(author, { isPrivate: true }),
    ]);
    const forgedFields = [
      { userId: stranger.uid },
      { journeyId: 'missing-journey' },
      { journeyTitle: 'Another title' },
      { journeyCategory: 'health' },
      { isPrivate: true },
      { likesCount: 10 },
      { commentsCount: 1 },
      { content: 'x'.repeat(501) },
      { content: 42 },
      { moment: 'sideways' },
      { linkUrl: 'javascript:alert(1)' },
      { linkUrl: null },
    ];

    await Promise.all(
      forgedFields.map((fields) => expectRefused(writePost(author, newPost(author, publicJourney, fields)))),
    );
    await expectRefused(writePost(author, newPost(author, privateJourney, { isPrivate: false })));
    await expectRefused(writePost(stranger, newPost(stranger, publicJourney)));
  });
});

describe.concurrent('editing and deleting posts', () => {
  it('lets the owner edit the step but not its owner or counts', async () => {
    const [owner, visitor] = await Promise.all([signInMember('owner'), signInMember('visitor')]);
    const post = await createPost(owner);
    const ownPost = doc(owner.db, 'posts', post.id);

    await expectAllowed(updateDoc(ownPost, { content: 'Edited', moment: 'down', linkUrl: 'http://example.com' }));
    await expectAllowed(updateDoc(ownPost, { linkUrl: deleteField() }));
    await expectRefused(updateDoc(ownPost, { content: 'x'.repeat(501) }));
    await expectRefused(updateDoc(ownPost, { moment: 'sideways' }));
    await expectRefused(updateDoc(ownPost, { linkUrl: 'ftp://example.com' }));
    await expectRefused(updateDoc(ownPost, { userId: visitor.uid }));
    await expectRefused(updateDoc(ownPost, { likesCount: 99 }));
    await expectRefused(updateDoc(ownPost, { commentsCount: 99 }));
    await expectRefused(updateDoc(ownPost, { content: 'Edited again', commentsCount: increment(1) }));
  });

  it('lets the owner move a step only to their own journey, with its privacy', async () => {
    const [owner, stranger] = await Promise.all([signInMember('owner'), signInMember('stranger')]);
    const [post, publicJourney, privateJourney, foreignJourney] = await Promise.all([
      createPost(owner),
      createJourney(owner, { title: 'Second' }),
      createJourney(owner, { title: 'Hidden', isPrivate: true }),
      createJourney(stranger),
    ]);
    const ownPost = doc(owner.db, 'posts', post.id);

    await expectRefused(updateDoc(ownPost, { journeyId: foreignJourney.id }));
    await expectRefused(updateDoc(ownPost, { journeyId: foreignJourney.id, isPrivate: true }));
    await expectRefused(updateDoc(ownPost, { journeyId: publicJourney.id }));
    await expectAllowed(updateDoc(ownPost, { journeyId: publicJourney.id, journeyTitle: 'Second' }));
    await expectRefused(updateDoc(ownPost, { journeyId: privateJourney.id, journeyTitle: 'Hidden' }));
    await expectAllowed(
      updateDoc(ownPost, { journeyId: privateJourney.id, journeyTitle: 'Hidden', isPrivate: true }),
    );
    await expectRefused(updateDoc(ownPost, { isPrivate: false }));
  });

  it('refuses edits and deletion by anyone else', async () => {
    const [owner, visitor] = await Promise.all([signInMember('owner'), signInMember('visitor')]);
    const post = await createPost(owner);
    const foreignPost = doc(visitor.db, 'posts', post.id);

    await expectRefused(updateDoc(foreignPost, { content: 'Hacked' }));
    await expectRefused(deleteDoc(foreignPost));
  });

  it('lets the owner delete the step with its counts', async () => {
    const owner = await signInMember('owner');
    const post = await createPost(owner);
    const batch = writeBatch(owner.db);
    batch.delete(doc(owner.db, 'posts', post.id));
    batch.update(doc(owner.db, 'journeys', post.journeyId), { stepsCount: 0, lastStepAt: null });
    batch.update(doc(owner.db, 'users', owner.uid), { stepsCount: 0 });

    await expectAllowed(batch.commit());
  });
});
