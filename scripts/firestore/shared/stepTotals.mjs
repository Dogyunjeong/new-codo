import { FieldValue, Timestamp } from 'firebase-admin/firestore';

// What a user or journey document says about its steps. Pure functions: posts in,
// stored fields out. These documents can be read without the post, so nothing here
// may give away a step that its author keeps private.

const isCounted = (post) => post.isStepPrivate !== true;

/** When a step happened. Old posts do not say so, and count as having happened when shared. */
export const readHappenedAt = (post) => {
  if (post.happenedAt instanceof Timestamp) {
    return post.happenedAt;
  }

  if (post.createdAt instanceof Timestamp) {
    return post.createdAt;
  }

  return null;
};

const toMillis = (time) => (time instanceof Timestamp ? time.toMillis() : 0);

/** The order of a journey, the other way round. Same as in the app's stepTime.mts. */
const compareLatestFirst = (postA, postB) =>
  toMillis(readHappenedAt(postB)) - toMillis(readHappenedAt(postA)) ||
  toMillis(postB.createdAt) - toMillis(postA.createdAt);

const getPhotoUrls = (post) =>
  (post.mediaFiles ?? [])
    .filter((mediaFile) => mediaFile.type === 'image')
    .map((mediaFile) => mediaFile.originalUrl ?? mediaFile.gcsUrl)
    .filter(Boolean);

/** The latest step photo, as in the app. For a journey without any, see findCoverRemoval. */
const getCover = (latestPostsFirst) => {
  const [coverImageUrl] = latestPostsFirst.flatMap(getPhotoUrls);

  if (!coverImageUrl) {
    return {};
  }

  return { coverImageUrl };
};

export const countSteps = (posts) => posts.filter(isCounted).length;

/** The number of steps, when the latest one happened, and the cover. */
export const getJourneyTotals = (posts) => {
  const latestPostsFirst = posts.filter(isCounted).sort(compareLatestFirst);
  const [latestPost] = latestPostsFirst;

  return {
    stepsCount: latestPostsFirst.length,
    lastStepAt: latestPost ? readHappenedAt(latestPost) : null,
    ...getCover(latestPostsFirst),
  };
};

const isPhotoOf = (post, photoUrl) =>
  (post.mediaFiles ?? []).some(({ originalUrl, gcsUrl }) =>
    [originalUrl, gcsUrl].includes(photoUrl),
  );

/**
 * A journey without step photos keeps the cover it has, unless that is a photo of a
 * private step: everyone who can read the journey would see it.
 */
export const findCoverRemoval = (journey, posts) => {
  if (!journey.coverImageUrl || getJourneyTotals(posts).coverImageUrl) {
    return {};
  }

  const isPhotoOfPrivateStep = posts
    .filter((post) => !isCounted(post))
    .some((post) => isPhotoOf(post, journey.coverImageUrl));

  if (!isPhotoOfPrivateStep) {
    return {};
  }

  return { coverImageUrl: FieldValue.delete() };
};
