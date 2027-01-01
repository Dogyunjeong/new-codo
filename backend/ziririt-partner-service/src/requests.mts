import {
  PARTNER_DISPLAY_NAME_MAX_LENGTH,
  PARTNER_PAGE_DEFAULT_LIMIT,
  PARTNER_PAGE_MAX_LIMIT,
  REPORT_REASONS,
  STEP_CONTENT_MAX_LENGTH,
  type ReportReason,
  type ShareMilestoneRequest,
} from '@base/shared-types';
import { normalizeLanguageCode } from './languages.mts';
import { isPossibleDocumentId, PartnerError } from './partnerContext.mts';
import { parseCursor, type PostPosition } from './postCursor.mts';

// Turns what a request says into what the rest may rely on. Refuses everything else.

type Fields = Record<string, unknown>;

const refuse = (message: string): never => {
  throw new PartnerError('invalid-request', message);
};

/** A field that is not known is refused too, so nobody thinks that it does something. */
const readBody = (body: unknown, fieldNames: string[]): Fields => {
  if (typeof body !== 'object' || body === null || Array.isArray(body)) {
    return refuse('The body must be a JSON object');
  }

  if (Object.keys(body).some((name) => !fieldNames.includes(name))) {
    return refuse(`The body may only have: ${fieldNames.join(', ')}`);
  }

  return body as Fields;
};

const readText = (fields: Fields, name: string, maxLength: number): string => {
  const value = fields[name];
  const text = typeof value === 'string' && value.isWellFormed() ? value.trim() : '';

  if (!text || text.length > maxLength) {
    return refuse(`${name} must be text of 1 to ${maxLength} characters`);
  }

  return text;
};

const readShareId = ({ shareId }: Fields): string => {
  if (typeof shareId !== 'string' || !/^[\w-]{1,64}$/.test(shareId)) {
    return refuse("shareId must be 1 to 64 letters, digits, '-' or '_'");
  }

  return shareId;
};

const readLearningLanguage = ({ learningLanguage }: Fields): string => {
  const languageCode =
    typeof learningLanguage === 'string' ? normalizeLanguageCode(learningLanguage) : null;

  return languageCode ?? refuse("learningLanguage must be the code of a language, such as 'ko'");
};

export const readShareRequest = (body: unknown): ShareMilestoneRequest => {
  const fields = readBody(body, ['shareId', 'content', 'learningLanguage', 'displayName']);

  return {
    shareId: readShareId(fields),
    content: readText(fields, 'content', STEP_CONTENT_MAX_LENGTH),
    learningLanguage: readLearningLanguage(fields),
    ...(fields.displayName !== undefined && {
      displayName: readText(fields, 'displayName', PARTNER_DISPLAY_NAME_MAX_LENGTH),
    }),
  };
};

export const readReportReason = (body: unknown): ReportReason => {
  const { reason } = readBody(body, ['reason']);

  return (
    REPORT_REASONS.find((knownReason) => knownReason === reason) ??
    refuse(`reason must be one of: ${REPORT_REASONS.join(', ')}`)
  );
};

export interface PageRequest {
  limit: number;
  /** The last post of the page before. Null for the first page. */
  after: PostPosition | null;
}

const readLimit = ({ limit }: Fields): number => {
  if (limit === undefined) {
    return PARTNER_PAGE_DEFAULT_LIMIT;
  }

  const count = typeof limit === 'string' && /^\d{1,3}$/.test(limit) ? Number(limit) : 0;

  if (count < 1 || count > PARTNER_PAGE_MAX_LIMIT) {
    return refuse(`limit must be a number from 1 to ${PARTNER_PAGE_MAX_LIMIT}`);
  }

  return count;
};

const readCursor = ({ cursor }: Fields): PostPosition | null => {
  if (cursor === undefined) {
    return null;
  }

  return parseCursor(cursor) ?? refuse('cursor must be the nextCursor of another page');
};

export const readPageRequest = (query: unknown): PageRequest => ({
  limit: readLimit(query as Fields),
  after: readCursor(query as Fields),
});

/** An id from the address. */
export const readId = (params: unknown, name: 'postId' | 'userId'): string => {
  const id = (params as Fields)[name];

  return isPossibleDocumentId(id) ? id : refuse(`${name} is not a valid id`);
};
