import type { JourneyCategory } from '../journeys/JourneyCategory.type.mts';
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
 * | `POST /posts` | `SharePostRequest` | 200 `PartnerPost`, also when it was shared before |
 * | `GET /posts?limit=&cursor=` and the fields of `PartnerPostFilter` | | 200 `PartnerPostPage`, newest first |
 * | `GET /posts/:postId` | | 200 `PartnerPost` |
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

/** As many fields as `data` may have, and as long as its JSON may be, in characters. */
export const PARTNER_DATA_MAX_FIELDS = 20;
export const PARTNER_DATA_MAX_LENGTH = 2000;
export const PARTNER_JOURNEY_TITLE_MAX_LENGTH = 80;

/** As many tags as a post may have. */
export const PARTNER_TAGS_MAX_COUNT = 5;

/**
 * Facts for the partner app's own card, such as `{ lessons: 10, course: 'ko-basics' }`, so
 * that it can show a post its own way and in the reader's language. Ziririt shows only
 * `content`, but anyone can read these too: nothing private belongs here. Field names
 * have 1 to 40 letters, digits or '_', and do not start with a digit or '__'.
 */
export type PartnerPostData = Record<string, string | number | boolean>;

/** A journey of the app's own making, for posts that are not just about one language. */
export interface PartnerJourney {
  /** The app's name for it: 1 to 40 lowercase letters, digits or '-'. One journey for each. */
  key: string;
  /** What people in Ziririt read, 1 to 80 characters. The one of the first share stays. */
  title: string;
  /** 'learning' when left out. The one of the first share stays. */
  category?: JourneyCategory;
}

/** Needs `learningLanguage` or `journey`, or both: then `journey` decides where it goes. */
export interface SharePostRequest {
  /**
   * Chosen by the app before the first try and kept for every next one, so that trying
   * again never shares twice. 1 to 64 letters, digits, '-' or '_'. Unique per learner.
   */
  shareId: string;
  /** What everyone in Ziririt and the partner app reads. 1 to 500 characters, trimmed. */
  content: string;
  /** Such as 'ko' or 'pt-BR'. Without `journey`, each language gets its own: "Learning Korean". */
  learningLanguage?: string;
  journey?: PartnerJourney;
  /** The app's own sort of post, such as 'streak': 1 to 40 lowercase letters, digits or '-'. */
  kind?: string;
  /**
   * For filters, such as 'beginner' or '30-day-challenge'. At most 5, none twice, each like
   * `kind`. Public, as everything here.
   */
  tags?: string[];
  data?: PartnerPostData;
  /** Ziririt marks it as a milestone. False when left out. */
  isMilestone?: boolean;
  /**
   * The public name, at most 50 characters. Leave it out to keep the one from before;
   * without any, people see a made-up username.
   */
  displayName?: string;
}

/**
 * Each one narrows the list further. Without any, it holds all posts of the partner app.
 * `tag` goes together with `learningLanguage`, but not with `kind` or `author`.
 */
export interface PartnerPostFilter {
  /** Exactly as it was shared: 'ko' does not find 'ko-KR'. */
  learningLanguage?: string;
  kind?: string;
  tag?: string;
  /** A `userId`, or 'me' for the learner's own posts. */
  author?: string;
}

export interface PartnerPostAuthor {
  userId: string;
  /** The username when the person has no name. */
  displayName: string;
  avatarUrl?: string;
}

/** A public post that was shared from the partner app the learner is logged in to. */
export interface PartnerPost {
  /** Tells it apart from the app's own posts in a mixed list. */
  type: 'ziririt';
  id: string;
  author: PartnerPostAuthor;
  content: string;
  /** Empty for now: the SDK cannot share photos yet. */
  photoUrls: string[];
  learningLanguage?: string;
  journeyTitle: string;
  kind?: string;
  /** Empty when it was shared without any. */
  tags: string[];
  data?: PartnerPostData;
  isMilestone: boolean;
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
