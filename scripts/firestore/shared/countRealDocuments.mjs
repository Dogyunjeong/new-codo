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

export const readRealJourneyTotals = async (firestore, journeyId) => {
  const journeyPosts = firestore.collection('posts').where('journeyId', '==', journeyId);
  const [stepsCount, newestPosts] = await Promise.all([
    countMatches(journeyPosts),
    journeyPosts.orderBy('createdAt', 'desc').limit(1).get(),
  ]);
  const newestCreatedAt = newestPosts.docs[0]?.get('createdAt');

  if (newestCreatedAt instanceof Timestamp) {
    return { stepsCount, lastStepAt: newestCreatedAt };
  }

  return { stepsCount, lastStepAt: null };
};

export const countRealPostTotals = async (firestore, postId) => {
  const post = firestore.collection('posts').doc(postId);
  const [likesCount, commentsCount] = await Promise.all([
    countMatches(post.collection('likes')),
    countMatches(post.collection('comments')),
  ]);

  return { likesCount, commentsCount };
};
