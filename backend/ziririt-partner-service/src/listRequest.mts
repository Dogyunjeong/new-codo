import { PARTNER_PAGE_DEFAULT_LIMIT, PARTNER_PAGE_MAX_LIMIT } from '@base/shared-types';
import { isPossibleDocumentId, type Learner } from './partnerContext.mts';
import { parseCursor, type PostPosition } from './postCursor.mts';
import {
  readFields,
  readLearningLanguage,
  readOptional,
  readSlug,
  refuse,
} from './requestFields.mts';

export interface ListRequest {
  limit: number;
  /** The last post of the page before. Null for the first page. */
  after: PostPosition | null;
  learningLanguage?: string;
  kind?: string;
  /** Never together with `kind` or `authorId`. */
  tag?: string;
  authorId?: string;
}

const readLimit = (value: unknown): number => {
  const count = typeof value === 'string' && /^\d{1,3}$/.test(value) ? Number(value) : 0;

  if (count < 1 || count > PARTNER_PAGE_MAX_LIMIT) {
    return refuse(`limit must be a number from 1 to ${PARTNER_PAGE_MAX_LIMIT}`);
  }

  return count;
};

const readCursor = (value: unknown): PostPosition =>
  parseCursor(value) ?? refuse('cursor must be the nextCursor of another page');

const readAuthorId = (value: unknown, { userId }: Learner): string => {
  if (value === 'me') {
    return userId;
  }

  return isPossibleDocumentId(value) ? value : refuse("author must be 'me' or a userId");
};

/** Refuses a filter that is misspelled, instead of giving the posts of everybody. */
export const readListRequest = (query: unknown, learner: Learner): ListRequest => {
  const fields = readFields(query, 'The address', [
    'limit',
    'cursor',
    'learningLanguage',
    'kind',
    'tag',
    'author',
  ]);

  // Firestore joins no indexes for a field that holds a list, so each mix would need its own.
  if (fields.tag !== undefined && (fields.kind !== undefined || fields.author !== undefined)) {
    return refuse('tag goes together with learningLanguage, but not with kind or author');
  }

  return {
    limit: readOptional(fields, 'limit', readLimit) ?? PARTNER_PAGE_DEFAULT_LIMIT,
    after: readOptional(fields, 'cursor', readCursor) ?? null,
    learningLanguage: readOptional(fields, 'learningLanguage', readLearningLanguage),
    kind: readOptional(fields, 'kind', readSlug),
    tag: readOptional(fields, 'tag', readSlug),
    authorId: readOptional(fields, 'author', (author) => readAuthorId(author, learner)),
  };
};
