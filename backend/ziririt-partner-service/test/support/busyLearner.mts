import { randomUUID } from 'node:crypto';
import { addReaction } from '../../src/reactions.mts';
import { blockPerson } from '../../src/blocks.mts';
import type { PartnerContext } from '../../src/partnerContext.mts';
import { reportPost } from '../../src/reports.mts';
import { sharePost } from '../../src/sharing.mts';
import {
  commentInApp,
  createZiriritPost,
  followInApp,
  likeInApp,
  quoteInApp,
} from './appActions.mts';
import { createLearner, createPost, createZiriritUser } from './emulator.mts';
import {
  readDocument,
  readDocumentsWith,
  storeDocuments,
  type DocumentsByPath,
} from './storedDocuments.mts';

export interface BusyLearner {
  ctx: PartnerContext;
  /** A public one of the learner. */
  postId: string;
  /** Follows the learner, and is followed. */
  friendId: string;
  /** A public one, which quotes the learner. */
  friendPostId: string;
  /** Somebody else from Woojoolearn, who does not follow the learner. */
  classmate: PartnerContext;
  /** The learner and everybody who has to do with them. */
  peopleIds: string[];
  /** All that may be stored for these people once the learner is deleted. */
  remainingDocuments: DocumentsByPath;
}

/** A learner for whom everything is stored that can be, between people who stay. */
export const createBusyLearner = async (): Promise<BusyLearner> => {
  const [ctx, classmate] = [createLearner(), createLearner()];
  const { userId } = ctx.learner;
  const [postId, otherPostId] = [randomUUID(), randomUUID()];
  const [friend, fan, stranger] = await Promise.all([
    createZiriritUser(),
    createZiriritUser(),
    createZiriritUser(),
  ]);
  const [friendPost, privatePost, classmatePost] = await Promise.all([
    createZiriritPost({ userId: friend.id, inspiredFromPostId: postId }),
    createZiriritPost({ userId: fan.id, isPrivate: true, inspiredFromPostId: otherPostId }),
    createPost({ userId: classmate.learner.userId }),
  ]);
  const peopleIds = [userId, classmate.learner.userId, friend.id, fan.id, stranger.id];

  await likeInApp(fan.id, friendPost.id);
  await commentInApp(fan.id, friendPost.id, 'Well done');
  await likeInApp(friend.id, classmatePost.id);
  await followInApp(fan.id, friend.id);
  await followInApp(friend.id, fan.id);

  // Whatever follows has to disappear again, except for what is kept on purpose.
  const documentsBefore = await readDocumentsWith(peopleIds);

  const post = await createPost({ userId, id: postId });
  const otherPost = await createPost({ userId, id: otherPostId, journeyId: post.journeyId });
  await createPost({ userId, journeyId: post.journeyId, isPrivate: true, isStepPrivate: true });
  await createPost({ userId });
  await sharePost(ctx, {
    shareId: 'seven-days',
    content: 'Seven days in a row',
    journey: { key: 'streaks', title: 'My streaks' },
    kind: 'streak',
    tags: ['seven-days'],
    data: { days: 7 },
  });

  await addReaction(ctx, post.id);
  await addReaction(ctx, classmatePost.id);
  await likeInApp(userId, friendPost.id);
  await commentInApp(userId, friendPost.id, 'Great');
  await commentInApp(userId, friendPost.id, 'Really great');
  await commentInApp(userId, classmatePost.id, 'Me too');
  await followInApp(userId, friend.id);
  await blockPerson(ctx, stranger.id);
  await storeDocuments({
    [`users/${userId}/private/account`]: { email: 'learner@example.com' },
    [`users/${userId}/savedSteps/${friendPost.id}`]: { createdAt: new Date() },
    [`usernames/old_${userId}`]: { userId, createdAt: new Date() },
  });

  await followInApp(friend.id, userId);
  await followInApp(fan.id, userId);
  await likeInApp(friend.id, post.id);
  await addReaction(classmate, otherPost.id);
  await commentInApp(fan.id, post.id, 'Congratulations');
  await quoteInApp(friendPost.id, post.id);
  await quoteInApp(privatePost.id, otherPost.id);

  await reportPost(ctx, classmatePost.id, 'spam');
  await reportPost(classmate, post.id, 'other');
  const keptPaths = [
    `blocks/${stranger.id}_${userId}`,
    `reports/${userId}_${classmatePost.id}`,
    `reports/${classmate.learner.userId}_${post.id}`,
  ];
  await storeDocuments({
    [keptPaths[0]]: { blockerId: stranger.id, blockedId: userId, createdAt: new Date() },
  });
  const keptDocuments = await Promise.all(
    keptPaths.map(async (path) => [path, await readDocument(path)]),
  );

  return {
    ctx,
    postId: post.id,
    friendId: friend.id,
    friendPostId: friendPost.id,
    classmate,
    peopleIds,
    remainingDocuments: { ...documentsBefore, ...Object.fromEntries(keptDocuments) },
  };
};
