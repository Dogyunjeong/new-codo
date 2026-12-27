import { toLowerForSearch } from '../shared/text.mjs';
import { journeys } from './data/journeys.mjs';
import { people } from './data/people.mjs';
import { comments, follows, savedSteps } from './data/social.mjs';
import { steps } from './data/steps.mjs';
import { describeSeedPhotoFile } from './photos/seedPhotoFiles.mjs';
import { toSeedId } from './seedIds.mjs';

// Turns the seed data into Firestore documents, each { path, data }. Counts are
// left out here: writeSeedDocuments.mjs counts the documents that really exist.

const MINUTE_IN_MS = 60 * 1000;
const HOUR_IN_MS = 60 * MINUTE_IN_MS;
const DAY_IN_MS = 24 * HOUR_IN_MS;

// The same length the app uses when it copies an inspiring step.
const INSPIRATION_EXCERPT_LENGTH = 120;

const findByKey = (items, key) => {
  const item = items.find((candidate) => candidate.key === key);

  if (!item) {
    throw new Error(`The seed data points at "${key}", which does not exist.`);
  }

  return item;
};

const toExcerpt = (content) => {
  if (content.length <= INSPIRATION_EXCERPT_LENGTH) {
    return content;
  }

  return `${content.slice(0, INSPIRATION_EXCERPT_LENGTH).trimEnd()}…`;
};

const getAvatarUrl = (person) => describeSeedPhotoFile(toSeedId(person.key), 'avatar').downloadUrl;

const toMediaFile = (userId, photoKey) => {
  const { storagePath, downloadUrl } = describeSeedPhotoFile(userId, photoKey);
  return {
    type: 'image',
    originalUrl: downloadUrl,
    gcsUrl: downloadUrl,
    uploadedGCSKey: storagePath,
  };
};

const createDateReader = (now) => ({
  daysBeforeNow: (days) => new Date(now.getTime() - days * DAY_IN_MS),
  // Without a stated hour, steps are spread over the day instead of all at once.
  stepDate: (step) => {
    const hoursAgo = step.hoursAgo ?? (steps.indexOf(step) * 5) % 11;
    return new Date(now.getTime() - step.daysAgo * DAY_IN_MS - hoursAgo * HOUR_IN_MS);
  },
});

const buildUser = (person, dates) => {
  const createdAt = dates.daysBeforeNow(person.joinedDaysAgo);
  return {
    path: `users/${toSeedId(person.key)}`,
    data: {
      id: toSeedId(person.key),
      username: person.username,
      isUsernameChosen: true,
      displayName: person.displayName,
      displayNameLower: toLowerForSearch(person.displayName),
      bio: person.bio,
      avatarUrl: getAvatarUrl(person),
      interests: person.interests,
      isPrivate: false,
      createdAt,
      updatedAt: createdAt,
    },
  };
};

const buildUsername = (person, dates) => ({
  path: `usernames/${person.username}`,
  data: {
    userId: toSeedId(person.key),
    createdAt: dates.daysBeforeNow(person.joinedDaysAgo),
  },
});

const buildAccount = (person, dates) => ({
  path: `users/${toSeedId(person.key)}/private/account`,
  data: { email: person.email, updatedAt: dates.daysBeforeNow(person.joinedDaysAgo) },
});

/** The first photo of a journey is its cover, as in the app. */
const getCoverImageUrl = (journey, userId, dates) => {
  const firstStepWithPhoto = steps
    .filter((step) => step.journey === journey.key && step.photos)
    .toSorted((first, second) => dates.stepDate(first) - dates.stepDate(second))[0];

  if (!firstStepWithPhoto) {
    return undefined;
  }

  return describeSeedPhotoFile(userId, firstStepWithPhoto.photos[0]).downloadUrl;
};

const buildJourney = (journey, dates) => {
  const userId = toSeedId(findByKey(people, journey.owner).key);
  const createdAt = dates.daysBeforeNow(journey.startedDaysAgo);
  const newestStepTime = Math.max(
    createdAt.getTime(),
    ...steps
      .filter((step) => step.journey === journey.key)
      .map((step) => dates.stepDate(step).getTime()),
  );

  return {
    path: `journeys/${toSeedId(journey.key)}`,
    data: {
      id: toSeedId(journey.key),
      userId,
      title: journey.title,
      titleLower: toLowerForSearch(journey.title),
      description: journey.description,
      category: journey.category,
      emoji: journey.emoji,
      color: journey.color,
      coverImageUrl: getCoverImageUrl(journey, userId, dates),
      isPrivate: journey.isPrivate ?? false,
      createdAt,
      updatedAt: new Date(newestStepTime),
    },
  };
};

const buildInspiration = (step) => {
  if (!step.inspiredBy) {
    return {};
  }

  const inspiringStep = findByKey(steps, step.inspiredBy);
  const author = findByKey(people, findByKey(journeys, inspiringStep.journey).owner);

  return {
    inspiredFromPostId: toSeedId(inspiringStep.key),
    inspiredBy: {
      stepId: toSeedId(inspiringStep.key),
      authorId: toSeedId(author.key),
      authorUsername: author.username,
      authorAvatarUrl: getAvatarUrl(author),
      excerpt: toExcerpt(inspiringStep.content),
    },
  };
};

const buildPost = (step, dates) => {
  const journey = findByKey(journeys, step.journey);
  const userId = toSeedId(journey.owner);
  const createdAt = dates.stepDate(step);

  return {
    path: `posts/${toSeedId(step.key)}`,
    data: {
      id: toSeedId(step.key),
      userId,
      journeyId: toSeedId(journey.key),
      journeyTitle: journey.title,
      journeyCategory: journey.category,
      isPrivate: journey.isPrivate ?? false,
      content: step.content,
      mediaFiles: (step.photos ?? []).map((photoKey) => toMediaFile(userId, photoKey)),
      hashtags: step.hashtags,
      isMilestone: step.isMilestone ?? false,
      moment: step.moment ?? null,
      linkUrl: step.linkUrl,
      ...buildInspiration(step),
      createdAt,
      updatedAt: createdAt,
    },
  };
};

const buildLikes = (step, dates) =>
  (step.likedBy ?? []).map((personKey, index) => {
    const userId = toSeedId(findByKey(people, personKey).key);
    const postId = toSeedId(step.key);
    return {
      path: `posts/${postId}/likes/${userId}`,
      data: {
        userId,
        postId,
        postType: 'progress_post',
        createdAt: new Date(dates.stepDate(step).getTime() + (index + 1) * 25 * MINUTE_IN_MS),
      },
    };
  });

const buildComment = (comment, dates) => {
  const step = findByKey(steps, comment.step);
  const postId = toSeedId(step.key);
  const createdAt = new Date(
    dates.stepDate(step).getTime() + comment.minutesAfterStep * MINUTE_IN_MS,
  );

  return {
    path: `posts/${postId}/comments/${toSeedId(comment.key)}`,
    data: {
      id: toSeedId(comment.key),
      userId: toSeedId(findByKey(people, comment.author).key),
      postId,
      postType: 'progress_post',
      content: comment.content,
      mediaFiles: [],
      hashtags: [],
      parentCommentId: comment.replyTo && toSeedId(findByKey(comments, comment.replyTo).key),
      createdAt,
      updatedAt: createdAt,
    },
  };
};

const buildFollow = (follow, dates) => {
  const followerId = toSeedId(findByKey(people, follow.follower).key);
  const followingId = toSeedId(findByKey(people, follow.following).key);
  return {
    path: `follows/${followerId}_${followingId}`,
    data: { followerId, followingId, createdAt: dates.daysBeforeNow(follow.daysAgo) },
  };
};

const buildSavedStep = (savedStep, dates) => {
  const userId = toSeedId(findByKey(people, savedStep.person).key);
  const stepId = toSeedId(findByKey(steps, savedStep.step).key);
  return {
    path: `users/${userId}/savedSteps/${stepId}`,
    data: { stepId, createdAt: dates.daysBeforeNow(savedStep.daysAgo) },
  };
};

export const buildSeedDocuments = (now) => {
  const dates = createDateReader(now);

  return {
    users: people.map((person) => buildUser(person, dates)),
    usernames: people.map((person) => buildUsername(person, dates)),
    accounts: people.map((person) => buildAccount(person, dates)),
    journeys: journeys.map((journey) => buildJourney(journey, dates)),
    posts: steps.map((step) => buildPost(step, dates)),
    likes: steps.flatMap((step) => buildLikes(step, dates)),
    comments: comments.map((comment) => buildComment(comment, dates)),
    follows: follows.map((follow) => buildFollow(follow, dates)),
    savedSteps: savedSteps.map((savedStep) => buildSavedStep(savedStep, dates)),
  };
};
