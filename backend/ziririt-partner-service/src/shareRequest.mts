import {
  JOURNEY_CATEGORIES,
  PARTNER_DATA_MAX_FIELDS,
  PARTNER_DATA_MAX_LENGTH,
  PARTNER_DISPLAY_NAME_MAX_LENGTH,
  PARTNER_JOURNEY_TITLE_MAX_LENGTH,
  PARTNER_TAGS_MAX_COUNT,
  STEP_CONTENT_MAX_LENGTH,
  type PartnerJourney,
  type PartnerPostData,
  type SharePostRequest,
} from '@base/shared-types';
import {
  isObject,
  isStorableText,
  readFields,
  readLearningLanguage,
  readOneOf,
  readOptional,
  readSlug,
  readText,
  refuse,
  type Fields,
} from './requestFields.mts';

/** Tells where a post goes: to a journey of the app's own, or else to the one of its language. */
type Destination =
  | { journey: PartnerJourney; learningLanguage?: string }
  | { journey?: undefined; learningLanguage: string };

/** A `SharePostRequest` that is known to be valid. */
export type ShareRequest = Omit<SharePostRequest, keyof Destination> & Destination;

const readShareId = (value: unknown): string => {
  if (typeof value !== 'string' || !/^[\w-]{1,64}$/.test(value)) {
    return refuse("shareId must be 1 to 64 letters, digits, '-' or '_'");
  }

  return value;
};

const readJourney = (value: unknown): PartnerJourney => {
  const fields = readFields(value, 'journey', ['key', 'title', 'category']);

  return {
    key: readSlug(fields.key, 'key'),
    title: readText(fields.title, 'title', PARTNER_JOURNEY_TITLE_MAX_LENGTH),
    category: readOptional(fields, 'category', (category, name) =>
      readOneOf(category, name, JOURNEY_CATEGORIES),
    ),
  };
};

const readDestination = (fields: Fields): Destination => {
  const learningLanguage = readOptional(fields, 'learningLanguage', readLearningLanguage);
  const journey = readOptional(fields, 'journey', readJourney);

  if (journey) {
    return { journey, learningLanguage };
  }

  return learningLanguage ? { learningLanguage } : refuse('learningLanguage or journey is needed');
};

const readTags = (value: unknown): string[] => {
  if (!Array.isArray(value) || value.length > PARTNER_TAGS_MAX_COUNT) {
    return refuse(`tags must be a list of at most ${PARTNER_TAGS_MAX_COUNT}`);
  }

  const tags = value.map((tag) => readSlug(tag, 'Each tag'));

  return new Set(tags).size === tags.length ? tags : refuse('tags must not have one twice');
};

/** 'constructor' and the like are found on every object, also where nobody stored one. */
const isDataFieldName = (name: string): boolean =>
  /^(?!\d|__)\w{1,40}$/.test(name) && !(name in Object.prototype) && name !== 'prototype';

/** A number in JSON can be too large, and is then read as infinite. */
const isDataValue = (value: unknown): boolean =>
  isStorableText(value) || Number.isFinite(value) || typeof value === 'boolean';

const readData = (value: unknown): PartnerPostData => {
  if (!isObject(value) || Object.keys(value).length > PARTNER_DATA_MAX_FIELDS) {
    return refuse(`data must be a JSON object of at most ${PARTNER_DATA_MAX_FIELDS} fields`);
  }

  if (!Object.keys(value).every(isDataFieldName)) {
    return refuse(
      "A name in data must be 1 to 40 letters, digits or '_', and not start with a digit or '__'",
    );
  }

  if (!Object.values(value).every(isDataValue)) {
    return refuse('The values in data must be text, finite numbers, true or false');
  }

  if (JSON.stringify(value).length > PARTNER_DATA_MAX_LENGTH) {
    return refuse(`data must have at most ${PARTNER_DATA_MAX_LENGTH} characters as JSON`);
  }

  return value as PartnerPostData;
};

const readBoolean = (value: unknown, name: string): boolean =>
  typeof value === 'boolean' ? value : refuse(`${name} must be true or false`);

export const readShareRequest = (body: unknown): ShareRequest => {
  const fields = readFields(body, 'The body', [
    'shareId',
    'content',
    'learningLanguage',
    'journey',
    'kind',
    'tags',
    'data',
    'isMilestone',
    'displayName',
  ]);

  return {
    shareId: readShareId(fields.shareId),
    content: readText(fields.content, 'content', STEP_CONTENT_MAX_LENGTH),
    ...readDestination(fields),
    kind: readOptional(fields, 'kind', readSlug),
    tags: readOptional(fields, 'tags', readTags),
    data: readOptional(fields, 'data', readData),
    isMilestone: readOptional(fields, 'isMilestone', readBoolean),
    displayName: readOptional(fields, 'displayName', (displayName, name) =>
      readText(displayName, name, PARTNER_DISPLAY_NAME_MAX_LENGTH),
    ),
  };
};
