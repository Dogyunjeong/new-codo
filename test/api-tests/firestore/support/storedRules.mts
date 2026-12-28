import type { StepInspiration } from '@base/shared-types';
import { isDeepStrictEqual } from 'node:util';
import { server } from './storedDocuments.mts';

type StoredData = Record<string, unknown>;

/** What a transaction writes, by path. Undefined for a document that it deletes. */
export type StoredChanges = Map<string, StoredData | undefined>;

// The parts of firestore.rules that decide what the app has to write, and what together.

const isOwn = (data: StoredData | undefined): boolean => data?.userId === server.uid;

const getAfter = (changes: StoredChanges, path: string): StoredData | undefined =>
  changes.has(path) ? changes.get(path) : server.documents.get(path);

const getChangedKeys = (before: StoredData, after: StoredData): string[] =>
  [...new Set([...Object.keys(before), ...Object.keys(after)])].filter(
    (key) => !isDeepStrictEqual(before[key], after[key]),
  );

/** One up at a time, down by any amount, and never below 0. */
const isCountValid = (before: StoredData, after: StoredData, field: string): boolean => {
  const [countBefore, countAfter] = [before, after].map((data) => (data[field] ?? 0) as number);
  return Number.isInteger(countAfter) && countAfter >= 0 && countAfter <= countBefore + 1;
};

const getQuote = (post: StoredData): StepInspiration | undefined =>
  post.inspiredBy as StepInspiration | undefined;

/** Undefined when the post quotes none, or one that was deleted. */
const getQuotedPost = (changes: StoredChanges, post: StoredData): StoredData | undefined => {
  const quote = getQuote(post);
  return quote && getAfter(changes, `posts/${quote.stepId}`);
};

const hasNoQuoteOfHiddenPost = (changes: StoredChanges, post: StoredData): boolean => {
  const quotedPost = getQuotedPost(changes, post);

  return (
    !quotedPost || quotedPost.isPrivate === false || (isOwn(quotedPost) && post.isPrivate === true)
  );
};

const isNewQuoteValid = (changes: StoredChanges, post: StoredData): boolean => {
  const quotedPost = getQuotedPost(changes, post);
  const isAuthorNamed = !quotedPost || quotedPost.userId === getQuote(post)?.authorId;

  return isAuthorNamed && hasNoQuoteOfHiddenPost(changes, post);
};

const isNewPostValid = (changes: StoredChanges, post: StoredData): boolean => {
  const journey = getAfter(changes, `journeys/${post.journeyId}`);

  return (
    isOwn(post) &&
    isOwn(journey) &&
    server.documents.has(`users/${server.uid}`) &&
    post.happenedAt instanceof Date &&
    post.journeyTitle === journey?.title &&
    post.isPrivate === (journey?.isPrivate || (post.isStepPrivate ?? false)) &&
    isNewQuoteValid(changes, post)
  );
};

const isPostEditValid = (
  changes: StoredChanges,
  before: StoredData,
  after: StoredData,
): boolean => {
  const changedKeys = getChangedKeys(before, after);
  const journey = getAfter(changes, `journeys/${after.journeyId}`);
  const isPrivacyValid =
    after.isPrivate !== false ||
    ((after.isStepPrivate ?? false) === false &&
      isOwn(journey) &&
      journey?.isPrivate === false &&
      (!changedKeys.includes('isStepPrivate') || hasNoQuoteOfHiddenPost(changes, after)));

  return (
    isOwn(before) &&
    !changedKeys.some((key) => ['id', 'userId', 'likesCount', 'commentsCount'].includes(key)) &&
    (!changedKeys.includes('inspiredBy') || isNewQuoteValid(changes, after)) &&
    isPrivacyValid
  );
};

const isOwnQuoteRemovalValid = (before: StoredData, after: StoredData): boolean =>
  (before.inspiredBy as StoredData | undefined)?.authorId === server.uid &&
  before.isPrivate === false &&
  isDeepStrictEqual(getChangedKeys(before, after), ['inspiredBy']) &&
  !('inspiredBy' in after);

const isPostWriteValid = (
  changes: StoredChanges,
  before: StoredData | undefined,
  after: StoredData | undefined,
): boolean => {
  if (!after) {
    return isOwn(before);
  }

  if (!before) {
    return isNewPostValid(changes, after);
  }

  return isPostEditValid(changes, before, after) || isOwnQuoteRemovalValid(before, after);
};

export const isWriteAllowed = (changes: StoredChanges, path: string): boolean => {
  const [collection, id, subcollection] = path.split('/');
  const before = server.documents.get(path);
  const after = changes.get(path);

  // The author of a post deletes the comments and likes on it, whoever they are from.
  if (subcollection) {
    return collection === 'posts' && !after && isOwn(server.documents.get(`posts/${id}`));
  }

  if (collection === 'posts') {
    return isPostWriteValid(changes, before, after);
  }

  if (collection === 'journeys') {
    return isOwn(before) && (!after || isCountValid(before ?? {}, after, 'stepsCount'));
  }

  return (
    collection === 'users' &&
    id === server.uid &&
    ['stepsCount', 'journeysCount'].every((field) => isCountValid(before ?? {}, after ?? {}, field))
  );
};
