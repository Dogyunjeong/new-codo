import { isDeepStrictEqual } from 'node:util';
import { DEFAULT_JOURNEY_CATEGORY, JOURNEY_CATEGORIES } from '../shared/journeyCategories.mjs';
import { readHappenedAt } from '../shared/stepTotals.mjs';
import { toLowerForSearch } from '../shared/text.mjs';

// Pure functions: old document in, only the fields that must change out. A
// document that already follows the current data contract gives no changes.

const pickChangedFields = (document, targetFields) =>
  Object.fromEntries(
    Object.entries(targetFields).filter(
      ([field, target]) => !isDeepStrictEqual(document[field], target),
    ),
  );

const normalizeCategory = (category) => {
  if (JOURNEY_CATEGORIES.includes(category)) {
    return category;
  }

  return DEFAULT_JOURNEY_CATEGORY;
};

const normalizeMoment = (moment) => {
  if (moment === 'up' || moment === 'down') {
    return moment;
  }

  return null;
};

/** The app's own form: lowercase, one leading '#', no spaces, no repeats. */
export const normalizeHashtags = (hashtags) => {
  if (!Array.isArray(hashtags)) {
    return [];
  }

  const names = hashtags
    .filter((hashtag) => typeof hashtag === 'string')
    .map((hashtag) => hashtag.toLowerCase().replace(/[\s#]/g, ''))
    .filter((name) => name.length > 0);

  return [...new Set(names)].map((name) => `#${name}`);
};

const normalizeInterests = (interests) => {
  if (Array.isArray(interests)) {
    return interests;
  }

  return [];
};

/** A journey that never stored its privacy is treated as private, the safe side. */
const isJourneyPrivate = (journey) => journey.isPrivate !== false;

/** `usernameFields` holds the username the user must have, and maybe isUsernameChosen. */
export const findUserChanges = (user, usernameFields, realTotals) =>
  pickChangedFields(user, {
    ...usernameFields,
    // Some old users have no display name; the app then shows the username.
    displayNameLower: toLowerForSearch(user.displayName || usernameFields.username),
    interests: normalizeInterests(user.interests),
    ...realTotals,
  });

export const findJourneyChanges = (journey, realTotals) =>
  pickChangedFields(journey, {
    category: normalizeCategory(journey.category),
    titleLower: toLowerForSearch(journey.title ?? ''),
    isPrivate: isJourneyPrivate(journey),
    ...realTotals,
  });

const copyFieldsFromJourney = (post, journey) => {
  if (!journey) {
    return { isPrivate: true, journeyTitle: '', journeyCategory: DEFAULT_JOURNEY_CATEGORY };
  }

  return {
    // A post that is already private stays private. Its author may keep just this step
    // to themselves, or its journey may be on the way to private, because the app hides
    // the posts first and the journey last.
    isPrivate:
      isJourneyPrivate(journey) || post.isStepPrivate === true || post.isPrivate === true,
    journeyTitle: journey.title ?? '',
    journeyCategory: normalizeCategory(journey.category),
  };
};

/** Missing means the same as null, so it stays missing while the journey is in no community. */
const copyCommunityFromJourney = (post, journey) => {
  const journeyCommunity = journey?.community ?? null;

  if ((post.journeyCommunity ?? null) === journeyCommunity) {
    return {};
  }

  return { journeyCommunity };
};

/** A post without any date gets none: there is nothing to go by. */
const fillHappenedAt = (post) => {
  const happenedAt = readHappenedAt(post);

  if (!happenedAt) {
    return {};
  }

  return { happenedAt };
};

/** `journey` is null when the post's journey no longer exists. */
export const findPostChanges = (post, journey, realTotals) =>
  pickChangedFields(post, {
    ...copyFieldsFromJourney(post, journey),
    ...copyCommunityFromJourney(post, journey),
    ...fillHappenedAt(post),
    moment: normalizeMoment(post.moment),
    hashtags: normalizeHashtags(post.hashtags),
    ...realTotals,
  });
