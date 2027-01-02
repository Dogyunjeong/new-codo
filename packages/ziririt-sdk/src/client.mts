import type {
  BlockedPersonList,
  PartnerPost,
  PartnerPostFilter,
  PartnerPostPage,
  PartnerReactionState,
  ReportPostRequest,
  ReportReason,
  SharePostRequest,
} from '@base/shared-types';
import { parseBaseUrl } from './baseUrl.mts';
import { createShareId } from './createShareId.mts';
import { sendRequest } from './request.mts';
import type { PartnerCall, ZiriritFetch } from './request.mts';
import { MAX_TIMEOUT_MS } from './timeout.mts';
import { ZiriritError } from './ZiriritError.mts';

export type { ZiriritFetch } from './request.mts';

const DEFAULT_TIMEOUT_MS = 15_000;

export interface ZiriritClientOptions {
  /** Where Ziririt's server is, such as 'https://api.example.com'. Without '/api/...'. */
  baseUrl: string;
  /**
   * The login token of the person using your app, or null when nobody is signed in.
   * Asked before every request. With `true`, get a new one instead of a saved one.
   */
  getToken: (forceRefresh: boolean) => Promise<string | null>;
  /** Used in place of the global `fetch`. */
  fetch?: ZiriritFetch;
  /** The longest a call may take, getting the token included. 15 seconds by default. */
  timeoutMs?: number;
}

export interface ListPostsOptions extends PartnerPostFilter {
  limit?: number;
  cursor?: string | null;
}

/** Every call fails with a `ZiriritError` and can be repeated without doing harm. */
export interface ZiriritClient {
  /**
   * Shares a public post. Keep the same `shareId` for every try of the same post, so that
   * it is shared only once.
   */
  sharePost(request: SharePostRequest): Promise<PartnerPost>;
  getPost(postId: string): Promise<PartnerPost>;
  /** The posts shared from your app, newest first. Pass `nextCursor` on as `cursor`. */
  listPosts(options?: ListPostsOptions): Promise<PartnerPostPage>;
  /** Deletes a post of the person's own. */
  deletePost(postId: string): Promise<void>;
  react(postId: string): Promise<PartnerReactionState>;
  undoReaction(postId: string): Promise<PartnerReactionState>;
  reportPost(postId: string, reason: ReportReason): Promise<void>;
  listBlockedPeople(): Promise<BlockedPersonList>;
  /** Takes the `author.userId` of a post. */
  blockPerson(userId: string): Promise<void>;
  unblockPerson(userId: string): Promise<void>;
  /** Deletes all Ziririt keeps about the person. Call it before you delete their account. */
  deleteMyData(): Promise<void>;
  /** A new id for a post. Save it before the first try. */
  createShareId(): string;
}

export const createZiriritClient = (options: ZiriritClientOptions): ZiriritClient => {
  const { getToken, fetch, timeoutMs = DEFAULT_TIMEOUT_MS } = options;
  const baseUrl = parseBaseUrl(options.baseUrl);

  if (!(timeoutMs > 0 && timeoutMs <= MAX_TIMEOUT_MS)) {
    throw new ZiriritError('invalid-request', 'timeoutMs must be a positive number');
  }

  const send = <T,>(call: PartnerCall<T>): Promise<T> =>
    sendRequest({ baseUrl, getToken, fetch, timeoutMs }, call);

  // These are async so that an id that is refused rejects the promise like any other error.
  return {
    sharePost: async (request) =>
      send<PartnerPost>({ method: 'POST', path: '/posts', body: request, isAnswer: isPost }),

    getPost: async (postId) =>
      send<PartnerPost>({ method: 'GET', path: postPath(postId), isAnswer: isPost }),

    listPosts: async ({ limit, cursor, learningLanguage, kind, tag, author } = {}) => {
      const query = Object.entries({ limit, cursor, learningLanguage, kind, tag, author })
        // An empty filter is sent, so that Ziririt refuses it instead of listing everything.
        .filter(([, value]) => value !== undefined && value !== null)
        .map(([name, value]) => `${name}=${encode(String(value), name)}`)
        .join('&');

      return send<PartnerPostPage>({
        method: 'GET',
        path: query ? `/posts?${query}` : '/posts',
        isAnswer: ({ posts }) => Array.isArray(posts),
      });
    },

    deletePost: async (postId) => send<void>({ method: 'DELETE', path: postPath(postId) }),

    react: async (postId) =>
      send<PartnerReactionState>({
        method: 'PUT',
        path: `${postPath(postId)}/reaction`,
        isAnswer: isReactionState,
      }),

    undoReaction: async (postId) =>
      send<PartnerReactionState>({
        method: 'DELETE',
        path: `${postPath(postId)}/reaction`,
        isAnswer: isReactionState,
      }),

    reportPost: async (postId, reason) => {
      const body: ReportPostRequest = { reason };
      return send<void>({ method: 'PUT', path: `${postPath(postId)}/report`, body });
    },

    listBlockedPeople: async () =>
      send<BlockedPersonList>({
        method: 'GET',
        path: '/blocks',
        isAnswer: ({ people }) => Array.isArray(people),
      }),

    blockPerson: async (userId) => send<void>({ method: 'PUT', path: blockPath(userId) }),

    unblockPerson: async (userId) => send<void>({ method: 'DELETE', path: blockPath(userId) }),

    deleteMyData: async () => send<void>({ method: 'DELETE', path: '/me' }),

    createShareId,
  };
};

const isPost = ({ id }: Record<string, unknown>): boolean => typeof id === 'string';

const isReactionState = ({ reactionsCount }: Record<string, unknown>): boolean =>
  typeof reactionsCount === 'number';

const postPath = (postId: string): string => `/posts/${encodeId(postId, 'postId')}`;

const blockPath = (userId: string): string => `/blocks/${encodeId(userId, 'userId')}`;

const encodeId = (id: string, name: string): string => {
  // fetch takes '.' and '..' out of a path, which would turn the call into another one.
  if (typeof id !== 'string' || id === '' || id === '.' || id === '..') {
    throw new ZiriritError('invalid-request', `${name} is not a valid id`);
  }
  return encode(id, name);
};

const encode = (value: string, name: string): string => {
  try {
    return encodeURIComponent(value);
  } catch {
    // Half of a character that takes two, such as an emoji that was cut in the middle.
    throw new ZiriritError('invalid-request', `${name} is not valid text`);
  }
};
