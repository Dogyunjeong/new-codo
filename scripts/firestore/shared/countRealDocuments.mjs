import { countSteps, getJourneyTotals } from './stepTotals.mjs';

// Every stored count is a copy of how many documents there really are. These
// functions count the documents themselves.

const countMatches = async (query) => {
  const snapshot = await query.count().get();
  return snapshot.data().count;
};

const readPosts = async (query, ...fields) => {
  const { docs } = await query.select(...fields).get();
  return docs.map((post) => post.data());
};

/**
 * The posts are read instead of counted: a query cannot ask for posts that are not
 * private, because it skips the old ones that never say.
 */
export const countRealUserTotals = async (firestore, userId) => {
  const [posts, journeysCount, followersCount, followingCount] = await Promise.all([
    readPosts(firestore.collection('posts').where('userId', '==', userId), 'isStepPrivate'),
    countMatches(firestore.collection('journeys').where('userId', '==', userId)),
    countMatches(firestore.collection('follows').where('followingId', '==', userId)),
    countMatches(firestore.collection('follows').where('followerId', '==', userId)),
  ]);

  return { stepsCount: countSteps(posts), journeysCount, followersCount, followingCount };
};

/** Not sorted: a query sorted by `happenedAt` would leave out posts without it. */
export const readPostsOfJourney = (firestore, journeyId) =>
  readPosts(
    firestore.collection('posts').where('journeyId', '==', journeyId),
    'isStepPrivate',
    'happenedAt',
    'createdAt',
    'mediaFiles',
  );

export const readRealJourneyTotals = async (firestore, journeyId) =>
  getJourneyTotals(await readPostsOfJourney(firestore, journeyId));

export const countRealPostTotals = async (firestore, postId) => {
  const post = firestore.collection('posts').doc(postId);
  const [likesCount, commentsCount] = await Promise.all([
    countMatches(post.collection('likes')),
    countMatches(post.collection('comments')),
  ]);

  return { likesCount, commentsCount };
};
