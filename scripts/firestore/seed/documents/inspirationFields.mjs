import { journeys } from '../data/journeys.mjs';
import { people } from '../data/people.mjs';
import { steps } from '../data/steps.mjs';
import { findByKey } from '../findByKey.mjs';
import { toSeedId } from '../seedIds.mjs';
import { getAvatarUrl } from './userDocuments.mjs';

// The same length and cut as in packages/shared-api-controllers/src/inspirationExcerpt.mts,
// which Node cannot import here.
const INSPIRATION_EXCERPT_LENGTH = 120;

const toExcerpt = (content) => {
  if (content.length <= INSPIRATION_EXCERPT_LENGTH) {
    return content;
  }

  // With one character more, a word that ends exactly at the limit stays.
  const wholeWords = content.slice(0, INSPIRATION_EXCERPT_LENGTH + 1).replace(/\s+\S*$/, '');

  return `${wholeWords.replace(/[\s,;:]+$/, '')}…`;
};

export const buildInspiration = (step) => {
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
