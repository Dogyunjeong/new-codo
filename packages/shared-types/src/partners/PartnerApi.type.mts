import type { ReportReason } from '../safety/StepReport.type.mts';

/**
 * What the partner service and `@ziririt/sdk` say to each other.
 *
 * Every request carries the learner's own login token of the partner app as
 * `Authorization: Bearer <token>`. The service reads who the learner is and which app
 * they come from in that token, never in the request.
 *
 * | Call | Body | Answer |
 * | --- | --- | --- |
 * | `POST /posts` | `ShareMilestoneRequest` | 200 `PartnerPost`, also when it was shared before |
 * | `GET /posts?limit=&cursor=` | | 200 `PartnerPostPage`, newest first |
 * | `DELETE /posts/:postId` | | 204, also when it is gone already |
 * | `PUT /posts/:postId/reaction` | | 200 `PartnerReactionState` |
 * | `DELETE /posts/:postId/reaction` | | 200 `PartnerReactionState` |
 * | `PUT /posts/:postId/report` | `ReportPostRequest` | 204, also when reported before |
 * | `GET /blocks` | | 200 `BlockedPersonList` |
 * | `PUT /blocks/:userId` | | 204, also when blocked before |
 * | `DELETE /blocks/:userId` | | 204, also when not blocked |
 * | `DELETE /me` | | 204, also when there is nothing stored |
 *
 * Every other status comes with a `PartnerErrorBody`.
 */
export const PARTNER_API_PREFIX = '/api/partner/v1';

export const PARTNER_PAGE_DEFAULT_LIMIT = 20;
export const PARTNER_PAGE_MAX_LIMIT = 50;
export const PARTNER_DISPLAY_NAME_MAX_LENGTH = 50;

export interface ShareMilestoneRequest {
  /**
   * Chosen by the app before the first try and kept for every next one, so that trying
   * again never shares twice. 1 to 64 letters, digits, '-' or '_'. Unique per learner.
   */
  shareId: string;
  /** What everyone in Ziririt and the partner app reads. 1 to 500 characters, trimmed. */
  content: string;
  /** The language being learned, such as 'ko' or 'pt-BR'. Each one gets its own journey. */
  learningLanguage: string;
  /**
   * The public name, at most 50 characters. Leave it out to keep the one from before;
   * without any, people see a made-up username.
   */
  displayName?: string;
}

export interface PartnerPostAuthor {
  userId: string;
  /** The username when the person has no name. */
  displayName: string;
  avatarUrl?: string;
}

/** A public post that was shared from the partner app the learner is logged in to. */
export interface PartnerPost {
  id: string;
  author: PartnerPostAuthor;
  content: string;
  learningLanguage: string;
  /** ISO 8601. */
  createdAt: string;
  /** Everyone's, from the partner app and from Ziririt. */
  reactionsCount: number;
  isReactedByMe: boolean;
  isMine: boolean;
}

export interface PartnerPostPage {
  posts: PartnerPost[];
  /** Null when there is nothing more to load. */
  nextCursor: string | null;
}

export interface PartnerReactionState {
  reactionsCount: number;
  isReactedByMe: boolean;
}

export interface ReportPostRequest {
  reason: ReportReason;
}

export interface BlockedPersonList {
  people: PartnerPostAuthor[];
}

export const PARTNER_ERROR_CODES = [
  /** 400: a field is missing or not valid. */
  'invalid-request',
  /** 401: no token, or one that is expired, forged or from another app. */
  'not-signed-in',
  /** 403: a guest login. Posting, reacting and the rest need a real account. */
  'account-required',
  /** 403: a block stands between the two people. */
  'blocked',
  /** 404: no such post, or one the learner may not see. */
  'not-found',
  /** 409: the learner's data is being deleted right now. */
  'deletion-in-progress',
  /** 500 */
  'server-error',
] as const;

export type PartnerErrorCode = (typeof PARTNER_ERROR_CODES)[number];

export interface PartnerErrorBody {
  error: { code: PartnerErrorCode; message: string };
}
