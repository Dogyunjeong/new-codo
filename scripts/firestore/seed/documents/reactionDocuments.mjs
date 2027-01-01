import { people } from '../data/people.mjs';
import { comments } from '../data/social.mjs';
import { steps } from '../data/steps.mjs';
import { findByKey } from '../findByKey.mjs';
import { toSeedId } from '../seedIds.mjs';

const MINUTE_IN_MS = 60 * 1000;

export const buildLikes = (step, dates) =>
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

export const buildComment = (comment, dates) => {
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

export const buildSavedStep = (savedStep, dates) => {
  const userId = toSeedId(findByKey(people, savedStep.person).key);
  const stepId = toSeedId(findByKey(steps, savedStep.step).key);
  return {
    path: `users/${userId}/savedSteps/${stepId}`,
    data: { stepId, createdAt: dates.daysBeforeNow(savedStep.daysAgo) },
  };
};
