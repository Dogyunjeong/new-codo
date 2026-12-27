import { Timestamp } from 'firebase-admin/firestore';

// Every stored count is a copy of how many documents there really are. These
// functions count the documents themselves.

const countMatches = async (query) => {
  const snapshot = await query.count().get();
  return snapshot.data().count;
};

export const countRealUserTotals = async (firestore, userId) => {
  const [stepsCount, journeysCount, followersCount, followingCount] = await Promise.all([
    countMatches(firestore.collection('posts').where('userId', '==', userId)),
    countMatches(firestore.collection('journeys').where('userId', '==', userId)),
    countMatches(firestore.collection('follows').where('followingId', '==', userId)),
    countMatches(firestore.collection('follows').where('followerId', '==', userId)),
  ]);

  return { stepsCount, journeysCount, followersCount, followingCount };
};

const getPhotoUrls = (post) =>
  (post.get('mediaFiles') ?? [])
    .filter((mediaFile) => mediaFile.type === 'image')
    .map((mediaFile) => mediaFile.originalUrl ?? mediaFile.gcsUrl)
    .filter(Boolean);

/** The newest step photo, as in the app. A journey without photos keeps what it has. */
const readCover = (newestPostsFirst) => {
  const [coverImageUrl] = newestPostsFirst.flatMap(getPhotoUrls);

  if (!coverImageUrl) {
    return {};
  }

  return { coverImageUrl };
};

const readLastStepAt = (newestPostsFirst) => {
  const newestCreatedAt = newestPostsFirst[0]?.get('createdAt');

  if (newestCreatedAt instanceof Timestamp) {
    return newestCreatedAt;
  }

  return null;
};

/** Everything a journey copies from its steps: their number, the last date and the cover. */
export const readRealJourneyTotals = async (firestore, journeyId) => {
  const journeyPosts = firestore.collection('posts').where('journeyId', '==', journeyId);
  const [stepsCount, { docs: newestPostsFirst }] = await Promise.all([
    countMatches(journeyPosts),
    journeyPosts.orderBy('createdAt', 'desc').select('createdAt', 'mediaFiles').get(),
  ]);

  return {
    stepsCount,
    lastStepAt: readLastStepAt(newestPostsFirst),
    ...readCover(newestPostsFirst),
  };
};

export const countRealPostTotals = async (firestore, postId) => {
  const post = firestore.collection('posts').doc(postId);
  const [likesCount, commentsCount] = await Promise.all([
    countMatches(post.collection('likes')),
    countMatches(post.collection('comments')),
  ]);

  return { likesCount, commentsCount };
};
