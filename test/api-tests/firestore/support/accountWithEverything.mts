import { expect, onTestFinished } from 'vitest';
import { deleteAsAdmin, withAdminAccess } from './adminAccess.mts';
import type { EmulatorUser } from './emulatorUser.mts';
import { createJourneyWithStep, stepRequest } from './journeyWithStep.mts';
import {
  deleteFilesOf,
  findFilesOf,
  getChanges,
  readDocumentsWith,
  storePhotosOf,
  type DocumentsByPath,
} from './storedTraces.mts';
import { readUsername } from './storedUser.mts';

/** Somebody who used every part of the app, and the people they met there. */
export interface AccountWithEverything {
  leaver: EmulatorUser;
  friend: EmulatorUser;
  reader: EmulatorUser;
  opponent: EmulatorUser;
  /** Everything that must not be found any more: ids, names, and text only the leaver wrote. */
  traces: string[];
  leaverStepId: string;
  /** Steps of the friend that the leaver liked and commented on. */
  publicStepId: string;
  hiddenStepId: string;
  /** Steps of the friend that quote the leaver. */
  quotingStepId: string;
  hiddenQuotingStepId: string;
}

const storeOldStepWithoutJourney = (uid: string, content: string): Promise<void> =>
  withAdminAccess(async ({ db }) => {
    await db.collection('posts').add({ userId: uid, content, isPrivate: false });
  });

const createOwnContent = async (leaver: EmulatorUser, words: string): Promise<string> => {
  const avatarUrl = `https://example.com/media/${leaver.uid}/avatar.png`;
  await leaver.profiles.updateOwnProfile({
    displayName: 'Mina',
    bio: words,
    interests: [],
    avatarUrl,
  });

  const { step, journeyId } = await createJourneyWithStep(leaver, { content: words });
  await leaver.posts.createStep(stepRequest(journeyId, { content: words, isPrivate: true }));
  await createJourneyWithStep(leaver, { content: words, isPrivate: true });
  await leaver.profiles.createJourney({ title: 'Without steps', description: words });
  await storeOldStepWithoutJourney(leaver.uid, words);
  await storePhotosOf(leaver.uid, ['avatar.png', 'step.png', 'old/2024/step.png']);

  return step.id;
};

const reactTo = async (reader: EmulatorUser, stepId: string, comments: string[]): Promise<void> => {
  await reader.reactions.setStepLiked(stepId, true);
  await Promise.all(comments.map((comment) => reader.comments.addComment(stepId, comment)));
};

const createQuotes = async (friend: EmulatorUser, quotedStepId: string): Promise<string[]> => {
  const quoting = { inspiredFromStepId: quotedStepId };
  const { step } = await createJourneyWithStep(friend, quoting);
  const { step: hiddenStep } = await createJourneyWithStep(friend, { ...quoting, isPrivate: true });

  return [step.id, hiddenStep.id];
};

export const createAccountWithEverything = async (
  createUsers: (...names: string[]) => Promise<EmulatorUser[]>,
): Promise<AccountWithEverything> => {
  const [leaver, friend, reader, opponent] = await createUsers(
    'leaver',
    'friend',
    'reader',
    'opponent',
  );
  const words = `words-${crypto.randomUUID()}`;
  const username = await readUsername(leaver);
  const publicStep = await createJourneyWithStep(friend);
  const hiddenStep = await createJourneyWithStep(friend);
  const deletedStep = await createJourneyWithStep(friend);
  const leaverStepId = await createOwnContent(leaver, words);

  // Follows, and a block both ways.
  await friend.profiles.followUser(leaver.uid);
  await leaver.profiles.followUser(friend.uid);
  await reader.profiles.followUser(leaver.uid);
  await reader.profiles.followUser(friend.uid);
  await leaver.safety.blockUser(opponent.uid);
  await opponent.safety.blockUser(leaver.uid);

  // What people did with each other's steps.
  await reactTo(leaver, publicStep.step.id, [words, words]);
  await reactTo(leaver, hiddenStep.step.id, [words, words]);
  await reactTo(leaver, deletedStep.step.id, [words]);
  await reactTo(reader, publicStep.step.id, ['Well done']);
  await reactTo(reader, leaverStepId, ['Nice']);
  await reactTo(friend, leaverStepId, ['Great', 'Keep going']);
  await leaver.reactions.setStepSaved(publicStep.step.id, true);
  await friend.reactions.setStepSaved(leaverStepId, true);
  await leaver.safety.reportStep(publicStep.step.id, 'spam');
  await opponent.safety.reportStep(leaverStepId, 'spam');
  const [quotingStepId, hiddenQuotingStepId] = await createQuotes(friend, leaverStepId);
  await storePhotosOf(friend.uid, ['friend.png']);
  onTestFinished(() => deleteFilesOf(friend.uid));

  // What became of the friend's steps. Reactions can outlive a deleted one.
  await friend.profiles.updateJourney(hiddenStep.journeyId, { isPrivate: true });
  await deleteAsAdmin(`posts/${deletedStep.step.id}`);

  return {
    leaver,
    friend,
    reader,
    opponent,
    traces: [leaver.uid, leaver.email, username, words, leaverStepId],
    leaverStepId,
    publicStepId: publicStep.step.id,
    hiddenStepId: hiddenStep.step.id,
    quotingStepId,
    hiddenQuotingStepId,
  };
};

/** Holds the email, and the mark of a deletion that is not finished yet. */
export const getPrivateAccountPath = ({ uid }: EmulatorUser): string =>
  `users/${uid}/private/account`;

/** All documents that still hold a trace of a deleted account. */
export const getPathsThatStay = (account: AccountWithEverything): string[] =>
  [
    // Kept on purpose, see accountDeletionSteps.mts.
    `blocks/${account.opponent.uid}_${account.leaver.uid}`,
    `reports/${account.leaver.uid}_${account.publicStepId}`,
    `reports/${account.opponent.uid}_${account.leaverStepId}`,
    // They hold no more than the id of a step that is gone.
    `posts/${account.quotingStepId}`,
    `users/${account.friend.uid}/savedSteps/${account.leaverStepId}`,
    // A quote in a private step, which only the friend can find.
    `posts/${account.hiddenQuotingStepId}`,
  ].sort();

/** Everything the deletion may change in documents of other people. */
const getChangesForOthers = (account: AccountWithEverything): DocumentsByPath => ({
  [`users/${account.friend.uid}`]: { followersCount: 1, followingCount: 0 },
  [`users/${account.reader.uid}`]: { followingCount: 1 },
  [`posts/${account.publicStepId}`]: { likesCount: 1, commentsCount: 1 },
  [`posts/${account.hiddenStepId}`]: { likesCount: 0, commentsCount: 0 },
  [`posts/${account.quotingStepId}`]: { inspiredBy: undefined },
});

export const readDocumentsOfOthers = ({
  friend,
  reader,
  opponent,
}: AccountWithEverything): Promise<DocumentsByPath> =>
  readDocumentsWith([friend.uid, reader.uid, opponent.uid]);

/** Documents that are gone, though they were not of the leaver nor under a step of theirs. */
const findLostPaths = (
  { leaver, leaverStepId }: AccountWithEverything,
  before: DocumentsByPath,
  after: DocumentsByPath,
): string[] =>
  Object.keys(before).filter((path) => {
    const isOfLeaver =
      path.includes(leaver.uid) ||
      path.includes(leaverStepId) ||
      before[path].userId === leaver.uid;
    return !isOfLeaver && !(path in after);
  });

/** `before` is what `readDocumentsOfOthers` found before the deletion. */
export const expectOthersLoseNothing = async (
  account: AccountWithEverything,
  before: DocumentsByPath,
): Promise<void> => {
  const { friend } = account;
  const after = await readDocumentsOfOthers(account);

  expect(getChanges(before, after)).toEqual(getChangesForOthers(account));
  expect(findLostPaths(account, before, after)).toEqual([]);
  expect(Object.keys(after)).toContain(getPrivateAccountPath(friend));
  expect(await findFilesOf(friend.uid)).toEqual([`media/${friend.uid}/friend.png`]);
};
