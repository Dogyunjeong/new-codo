import { getAuth, signOut } from 'firebase/auth';
import {
  collection,
  collectionGroup,
  deleteDoc,
  deleteField,
  doc,
  documentId,
  getCountFromServer,
  getDoc,
  getDocs,
  increment,
  orderBy,
  query,
  setDoc,
  updateDoc,
  where,
  writeBatch,
  type DocumentData,
  type Query,
  type QueryConstraint,
} from 'firebase/firestore';
import { FieldValue } from 'firebase-admin/firestore';
import { describe, expect, it } from 'vitest';
import { withAdminAccess } from '../support/adminAccess.mts';
import type { SignedInFirebase } from '../support/signedInFirebase.mts';
import {
  addComment,
  createJourney,
  createPost,
  createPrivateStep,
  expectAllowed,
  expectRefused,
  followMember,
  inspirationFrom,
  likePost,
  newComment,
  newPost,
  signInMember,
  unlikePost,
  writePost,
  writeReport,
  type StoredDocument,
} from './rulesFixtures.mts';

// More posts than the documents that the rules may look up for one write.
const POSTS_PER_KIND = 25;

const updateAs = (
  member: SignedInFirebase,
  post: StoredDocument,
  changes: DocumentData,
): Promise<void> => updateDoc(doc(member.db, 'posts', post.id), changes);

const postsWhere = (member: SignedInFirebase, ...constraints: QueryConstraint[]): Query =>
  query(collection(member.db, 'posts'), ...constraints);

// ----- Everybody but the author -----

type CreateReader = (author: SignedInFirebase) => Promise<SignedInFirebase>;

const createStranger: CreateReader = () => signInMember('stranger');

const createFollower: CreateReader = async (author) => {
  const follower = await signInMember('follower');
  await followMember(follower, author.uid);
  return follower;
};

const createSignedOutReader: CreateReader = async () => {
  const reader = await signInMember('signedout');
  await signOut(getAuth(reader.db.app));
  return reader;
};

const readers: [string, CreateReader][] = [
  ['a stranger', createStranger],
  ['a follower', createFollower],
  ['someone who is signed out', createSignedOutReader],
];

describe.concurrent.each(readers)('a private step in a public journey, for %s', (_name, createReader) => {
  const createReaderAndStep = async () => {
    const author = await signInMember('author');
    const [reader, step] = await Promise.all([createReader(author), createPrivateStep(author)]);
    return { author, reader, step };
  };

  it('cannot be read, listed or counted', async () => {
    const { author, reader, step } = await createReaderAndStep();
    const refusedFilters = [
      [],
      [where('userId', '==', author.uid)],
      [where('journeyId', '==', step.journeyId)],
      [where('journeyId', '==', step.journeyId), orderBy('happenedAt'), orderBy('createdAt')],
      [where('journeyId', '==', step.journeyId), where('isStepPrivate', '==', true)],
      [where('journeyId', '==', step.journeyId), where('isPrivate', '==', true)],
      [where('journeyId', '==', step.journeyId), where('isPrivate', 'in', [true, false])],
      [where(documentId(), '==', step.id)],
    ];

    await expectRefused(getDoc(doc(reader.db, 'posts', step.id)));
    await Promise.all(
      refusedFilters.map(async (filters) => {
        await expectRefused(getDocs(postsWhere(reader, ...filters)));
        await expectRefused(getCountFromServer(postsWhere(reader, ...filters)));
      }),
    );
  });

  it('is left out of the lists and counts of public steps', async () => {
    const { author, reader, step } = await createReaderAndStep();
    const journey = (await getDoc(doc(author.db, 'journeys', step.journeyId))).data() as StoredDocument;
    const publicStep = newPost(author, journey);
    await writePost(author, publicStep);
    const publicSteps = postsWhere(
      reader,
      where('isPrivate', '==', false),
      where('journeyId', '==', journey.id),
      orderBy('happenedAt'),
      orderBy('createdAt'),
    );

    expect((await getDocs(publicSteps)).docs.map(({ id }) => id)).toEqual([publicStep.id]);
    expect((await getCountFromServer(publicSteps)).data().count).toBe(1);
  });

  it('shows none of its comments and likes', async () => {
    const { author, reader, step } = await createReaderAndStep();
    const comment = await addComment(author, step.id);
    await likePost(author, step.id);
    const comments = collection(reader.db, 'posts', step.id, 'comments');
    const likes = collection(reader.db, 'posts', step.id, 'likes');
    const isByAuthor = where('userId', '==', author.uid);

    await expectRefused(getDoc(doc(comments, comment.id)));
    await expectRefused(getDoc(doc(likes, author.uid)));
    await Promise.all(
      [
        comments,
        likes,
        query(collectionGroup(reader.db, 'comments'), isByAuthor),
        query(collectionGroup(reader.db, 'likes'), isByAuthor),
      ].map(async (reactions) => {
        await expectRefused(getDocs(reactions));
        await expectRefused(getCountFromServer(reactions));
      }),
    );
  });

  it('cannot be liked, commented on, reported or changed', async () => {
    const { reader, step } = await createReaderAndStep();
    const comment = newComment(reader, step.id);
    const refusedChanges: DocumentData[] = [
      { isPrivate: false },
      { isPrivate: false, isStepPrivate: false },
      { likesCount: increment(1) },
      { commentsCount: increment(1) },
      { content: 'Hacked' },
    ];

    await expectRefused(likePost(reader, step.id));
    await expectRefused(addComment(reader, step.id));
    await expectRefused(setDoc(doc(reader.db, 'posts', step.id, 'comments', comment.id), comment));
    await expectRefused(writeReport(reader, step));
    await Promise.all(refusedChanges.map((changes) => expectRefused(updateAs(reader, step, changes))));
    await expectRefused(deleteDoc(doc(reader.db, 'posts', step.id)));
  });
});

describe.concurrent('quoting a private step', () => {
  it.each([
    ['a stranger', createStranger],
    ['a follower', createFollower],
  ])('is refused for %s, in a public and in a private step', async (_name, createReader) => {
    const author = await signInMember('author');
    const [reader, step] = await Promise.all([createReader(author), createPrivateStep(author)]);
    const quote = inspirationFrom(author, step.id);
    const ownPost = await createPost(reader);

    await expectRefused(createPost(reader, quote));
    await expectRefused(createPost(reader, { ...quote, isPrivate: true }));
    await expectRefused(createPrivateStep(reader, quote));
    await expectRefused(updateAs(reader, ownPost, quote));
  });

  it('is refused once a step that could be quoted became private', async () => {
    const [author, reader] = await Promise.all([signInMember('author'), signInMember('reader')]);
    const step = await createPost(author);
    const quote = inspirationFrom(author, step.id);
    const quotingPost = await createPost(reader, quote);
    await updateAs(author, step, { isStepPrivate: true, isPrivate: true });

    await expectRefused(createPost(reader, quote));
    // The post that quoted it earlier can still be edited, and the author can clean it up.
    await expectAllowed(updateAs(reader, quotingPost, { content: 'Edited' }));
    await expectAllowed(updateAs(author, quotingPost, { inspiredBy: deleteField() }));
  });

  it('is open to its author, but only in another private step', async () => {
    const author = await signInMember('author');
    const quote = inspirationFrom(author, (await createPrivateStep(author)).id);

    await expectAllowed(createPrivateStep(author, quote));
    await expectAllowed(createPost(author, { ...quote, isPrivate: true }));
    await expectRefused(createPost(author, quote));
  });

  it('leaves public and deleted steps free to quote', async () => {
    const [author, reader] = await Promise.all([signInMember('author'), signInMember('reader')]);
    const [step, deletedStep] = await Promise.all([createPost(author), createPost(author)]);
    await deleteDoc(doc(author.db, 'posts', deletedStep.id));

    await expectAllowed(createPost(reader, inspirationFrom(author, step.id)));
    await expectAllowed(createPrivateStep(reader, inspirationFrom(author, step.id)));
    await expectAllowed(createPost(reader, inspirationFrom(author, deletedStep.id)));
  });
});

describe.concurrent('opening a private step that quotes another one', () => {
  const opened = { isStepPrivate: false, isPrivate: false };
  const hidden = { isStepPrivate: true, isPrivate: true };

  const createQuotingStep = async () => {
    const [author, reader] = await Promise.all([signInMember('author'), signInMember('reader')]);
    const step = await createPost(author);
    const quotingStep = await createPrivateStep(reader, inspirationFrom(author, step.id));
    return { author, reader, step, quotingStep };
  };

  it('is refused once the quoted step became private, unless the quote goes with it', async () => {
    const { author, reader, step, quotingStep } = await createQuotingStep();
    await updateAs(author, step, hidden);

    await expectRefused(updateAs(reader, quotingStep, opened));
    await expectAllowed(updateAs(reader, quotingStep, { content: 'Edited while private' }));
    await expectAllowed(updateAs(reader, quotingStep, { ...opened, inspiredBy: deleteField() }));
  });

  it('is allowed while the quoted step is public, and after it was deleted', async () => {
    const { author, reader, step, quotingStep } = await createQuotingStep();

    await expectAllowed(updateAs(reader, quotingStep, opened));
    await expectAllowed(updateAs(reader, quotingStep, hidden));
    await deleteDoc(doc(author.db, 'posts', step.id));
    await expectAllowed(updateAs(reader, quotingStep, opened));
  });

  it('never stops the step from being hidden again', async () => {
    const { author, reader, step, quotingStep } = await createQuotingStep();
    await updateAs(reader, quotingStep, opened);
    await updateAs(author, step, hidden);

    await expectAllowed(updateAs(reader, quotingStep, hidden));
  });

  it('is refused for an own private step too, and allowed for both together', async () => {
    const author = await signInMember('author');
    const step = await createPrivateStep(author);
    const quotingStep = await createPrivateStep(author, inspirationFrom(author, step.id));
    await expectRefused(updateAs(author, quotingStep, opened));

    const opening = writeBatch(author.db);
    [step, quotingStep].forEach(({ id }) => opening.update(doc(author.db, 'posts', id), opened));
    await expectAllowed(opening.commit());
  });
});

describe.concurrent('the author named in a quote', () => {
  it('must be the author of the quoted step', async () => {
    const [author, reader, stranger] = await Promise.all(
      ['author', 'reader', 'stranger'].map(signInMember),
    );
    const [step, ownPost] = await Promise.all([createPost(author), createPost(reader)]);
    const quote = inspirationFrom(author, step.id);
    const { authorId: _missingAuthorId, ...quoteWithoutAuthor } = quote.inspiredBy;
    const forgedQuotes = [
      inspirationFrom(stranger, step.id),
      inspirationFrom(reader, step.id),
      { ...quote, inspiredBy: quoteWithoutAuthor },
    ];

    await Promise.all(
      forgedQuotes.flatMap((forgedQuote) => [
        expectRefused(createPost(reader, forgedQuote)),
        expectRefused(createPrivateStep(reader, forgedQuote)),
        expectRefused(updateAs(reader, ownPost, forgedQuote)),
      ]),
    );
    await expectAllowed(updateAs(reader, ownPost, quote));
    await expectRefused(updateAs(reader, ownPost, { 'inspiredBy.authorId': stranger.uid }));
  });

  it('may be missing in an old quote, whose post can still be edited, hidden and opened', async () => {
    const [author, reader] = await Promise.all(['author', 'reader'].map(signInMember));
    const step = await createPost(author);
    const oldPost = await createPost(reader, inspirationFrom(author, step.id));
    await withAdminAccess(({ db }) =>
      db.doc(`posts/${oldPost.id}`).update({ 'inspiredBy.authorId': FieldValue.delete() }),
    );

    await expectAllowed(updateAs(reader, oldPost, { content: 'Edited' }));
    await expectAllowed(updateAs(reader, oldPost, { isStepPrivate: true, isPrivate: true }));
    await expectAllowed(updateAs(reader, oldPost, { isStepPrivate: false, isPrivate: false }));
    await expectAllowed(updateAs(reader, oldPost, { inspiredBy: deleteField() }));
  });
});

// ----- The author -----

describe.concurrent('the author of a private step', () => {
  it('can read, list, count, like, comment on and delete it', async () => {
    const author = await signInMember('author');
    const step = await createPrivateStep(author);
    const ownPrivateSteps = postsWhere(
      author,
      where('userId', '==', author.uid),
      where('isStepPrivate', '==', true),
    );

    await expectAllowed(getDoc(doc(author.db, 'posts', step.id)));
    expect((await getDocs(ownPrivateSteps)).docs.map(({ id }) => id)).toEqual([step.id]);
    expect((await getCountFromServer(ownPrivateSteps)).data().count).toBe(1);
    await expectAllowed(likePost(author, step.id));
    await expectAllowed(unlikePost(author, step.id));
    await expectAllowed(addComment(author, step.id));
    await expectAllowed(deleteDoc(doc(author.db, 'posts', step.id)));
  });

  it('can create it in a public and in a private journey, without touching any count', async () => {
    const author = await signInMember('author');
    const privateJourney = await createJourney(author, { isPrivate: true });

    await expectAllowed(createPrivateStep(author));
    await expectAllowed(writePost(author, newPost(author, privateJourney, { isStepPrivate: true })));
  });

  it('cannot create it with a privacy that does not fit the choice and the journey', async () => {
    const author = await signInMember('author');
    const [publicJourney, privateJourney] = await Promise.all([
      createJourney(author),
      createJourney(author, { isPrivate: true }),
    ]);
    const refusedFields = [
      { isStepPrivate: true, isPrivate: false },
      { isStepPrivate: false, isPrivate: true },
      { isStepPrivate: undefined, isPrivate: true },
      { isStepPrivate: 'yes', isPrivate: true },
      { isStepPrivate: null, isPrivate: false },
      { isStepPrivate: true, isPrivate: undefined },
    ];

    await Promise.all(
      refusedFields.map((fields) => expectRefused(writePost(author, newPost(author, publicJourney, fields)))),
    );
    await expectRefused(
      writePost(author, newPost(author, privateJourney, { isStepPrivate: true, isPrivate: false })),
    );
    // Missing counts as "not private".
    await expectAllowed(writePost(author, newPost(author, publicJourney, { isStepPrivate: undefined })));
  });

  it('can hide a step and open it again, with the counts in the same write', async () => {
    const [author, reader] = await Promise.all([signInMember('author'), signInMember('reader')]);
    const step = await createPost(author);
    const saveWithCounts = (changes: DocumentData, countChange: number): Promise<void> => {
      const batch = writeBatch(author.db);
      batch.update(doc(author.db, 'posts', step.id), changes);
      batch.update(doc(author.db, 'journeys', step.journeyId), { stepsCount: increment(countChange) });
      batch.update(doc(author.db, 'users', author.uid), { stepsCount: increment(countChange) });
      return batch.commit();
    };
    const readAsReader = () => getDoc(doc(reader.db, 'posts', step.id));
    await updateDoc(doc(author.db, 'journeys', step.journeyId), { stepsCount: 1 });
    await updateDoc(doc(author.db, 'users', author.uid), { stepsCount: 1 });

    await expectAllowed(saveWithCounts({ isStepPrivate: true, isPrivate: true }, -1));
    await expectRefused(readAsReader());
    await expectAllowed(updateAs(author, step, { content: 'Edited while private' }));
    await expectAllowed(saveWithCounts({ isStepPrivate: false, isPrivate: false }, 1));
    await expectAllowed(readAsReader());
  });

  it('can never make it public while it is still marked as private', async () => {
    const author = await signInMember('author');
    const [privateStep, publicStep] = await Promise.all([
      createPrivateStep(author),
      createPost(author),
    ]);

    await expectRefused(updateAs(author, privateStep, { isPrivate: false }));
    await expectRefused(updateAs(author, privateStep, { isPrivate: false, content: 'Edited' }));
    await expectRefused(updateAs(author, publicStep, { isStepPrivate: true }));
    await expectRefused(updateAs(author, publicStep, { isStepPrivate: 'yes', isPrivate: true }));
    await expectRefused(updateAs(author, publicStep, { isStepPrivate: null }));
  });

  it('cannot open a step of a private journey', async () => {
    const author = await signInMember('author');
    const journey = await createJourney(author, { isPrivate: true });
    const step = newPost(author, journey, { isStepPrivate: true });
    await writePost(author, step);

    await expectRefused(updateAs(author, step, { isStepPrivate: false, isPrivate: false }));
    await expectAllowed(updateAs(author, step, { isStepPrivate: false }));
  });
});

// Not concurrent: the batches keep the emulator busy.
describe('switching a journey that holds private steps', () => {
  it('opens only the steps that are not private themselves', async () => {
    const [author, reader] = await Promise.all([signInMember('author'), signInMember('reader')]);
    const journey = await createJourney(author, { isPrivate: true });
    // Each quotes another post, so looking all of those up would be refused.
    const createPosts = (isStepPrivate: boolean) =>
      Array.from({ length: POSTS_PER_KIND }, (_, index) =>
        newPost(author, journey, { isStepPrivate, ...inspirationFrom(reader, `gone-${index}`) }),
      );
    const [openPosts, privatePosts] = [createPosts(false), createPosts(true)];
    const allPosts = [...openPosts, ...privatePosts];
    // One by one, because here the quotes are looked up.
    await Promise.all(allPosts.map((post) => writePost(author, post)));

    const switchJourney = async (isPrivate: boolean): Promise<void> => {
      const updatePosts = async () => {
        const batch = writeBatch(author.db);
        allPosts.forEach((post) =>
          batch.update(doc(author.db, 'posts', post.id), {
            journeyTitle: journey.title,
            isPrivate: isPrivate || post.isStepPrivate,
          }),
        );
        await batch.commit();
      };
      const updateJourney = () =>
        updateDoc(doc(author.db, 'journeys', journey.id), { isPrivate });

      // Going private hides the posts first.
      if (isPrivate) {
        await updatePosts();
        await updateJourney();
        return;
      }

      await updateJourney();
      await updatePosts();
    };
    const readAsReader = (post: StoredDocument) => getDoc(doc(reader.db, 'posts', post.id));

    await expectAllowed(switchJourney(false));
    await expectAllowed(readAsReader(openPosts[0]));
    await expectRefused(readAsReader(privatePosts[0]));

    await expectAllowed(switchJourney(true));
    await expectRefused(readAsReader(openPosts[0]));
    await expectRefused(readAsReader(privatePosts[0]));
  });
});

describe.concurrent('the id of the try that opened a step', () => {
  it('is up to the author, as a short text', async () => {
    const [author, stranger] = await Promise.all([signInMember('author'), signInMember('stranger')]);
    const step = await createPrivateStep(author);
    const opened = { isStepPrivate: false, isPrivate: false };

    await Promise.all(
      [5, null, 'x'.repeat(65)].map((sharingId) =>
        expectRefused(updateAs(author, step, { ...opened, sharingId })),
      ),
    );
    await expectAllowed(updateAs(author, step, { ...opened, sharingId: 'try-1' }));
    await expectRefused(updateAs(stranger, step, { sharingId: 'try-2' }));
    await expectAllowed(updateAs(author, step, { sharingId: 'try-2' }));
    await expectAllowed(
      updateAs(author, step, { isStepPrivate: true, isPrivate: true, sharingId: deleteField() }),
    );
  });
});
