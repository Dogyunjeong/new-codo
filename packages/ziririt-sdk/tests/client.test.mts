import { inspect } from 'node:util';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { createZiriritClient, PARTNER_ERROR_CODES, ZiriritError } from '../src/index.mts';
import type {
  PartnerPost,
  SharePostRequest,
  ZiriritClient,
  ZiriritClientOptions,
} from '../src/index.mts';
import { startStandInServer } from './standInServer.mts';
import type { StandInServer } from './standInServer.mts';

const TOKEN = 'secret-token.abc_123';
const NEW_TOKEN = 'fresh-secret-token.def_456';
const API = '/api/partner/v1';

const post: PartnerPost = {
  type: 'ziririt',
  id: 'post-1',
  author: { userId: 'user-1', displayName: 'Mina' },
  content: '100 words learned 🎉',
  photoUrls: [],
  learningLanguage: 'ko',
  journeyTitle: 'Learning Korean',
  kind: 'words',
  tags: ['beginner', '30-day-challenge'],
  data: { words: 100, course: 'ko-basics', isFirst: true },
  isMilestone: true,
  createdAt: '2027-01-01T00:00:00.000Z',
  reactionsCount: 0,
  isReactedByMe: false,
  isMine: true,
};
const share: SharePostRequest = {
  shareId: 'share-1',
  content: post.content,
  learningLanguage: 'ko',
  journey: { key: 'words', title: 'My words', category: 'learning' },
  kind: 'words',
  tags: ['beginner', '30-day-challenge'],
  data: { words: 100, course: 'ko-basics', isFirst: true },
  isMilestone: true,
  displayName: 'Mina',
};
const errorBody = (code: string, message = 'No') => ({ error: { code, message } });

let server: StandInServer;
let getToken: ReturnType<typeof vi.fn<(forceRefresh: boolean) => Promise<string | null>>>;

beforeEach(async () => {
  server = await startStandInServer();
  getToken = vi.fn(async (forceRefresh: boolean) => (forceRefresh ? NEW_TOKEN : TOKEN));
});

afterEach(() => server.stop());

const createClient = (options: Partial<ZiriritClientOptions> = {}): ZiriritClient =>
  createZiriritClient({ baseUrl: server.baseUrl, getToken, ...options });

/** Waits for the error and checks that no login token is anywhere in it. */
const catchError = async (call: Promise<unknown>): Promise<ZiriritError> => {
  const error = await call.then(
    () => expect.fail('The call should have failed'),
    (reason: unknown) => reason,
  );
  expect(error).toBeInstanceOf(ZiriritError);

  const everything = `${inspect(error, { depth: 10, showHidden: true })}${JSON.stringify(error)}`;
  expect(everything).not.toContain(TOKEN);
  expect(everything).not.toContain(NEW_TOKEN);
  return error as ZiriritError;
};

describe('calls', () => {
  const reaction = { reactionsCount: 3, isReactedByMe: true };
  const page = { posts: [post], nextCursor: 'next' };
  const blocked = { people: [post.author] };

  it.each<
    [string, (client: ZiriritClient) => Promise<unknown>, string, string, unknown, number, unknown]
  >([
    ['sharePost', (c) => c.sharePost(share), 'POST', '/posts', share, 200, post],
    ['getPost', (c) => c.getPost('p/1'), 'GET', '/posts/p%2F1', undefined, 200, post],
    [
      'listPosts with a tag and a language',
      (c) => c.listPosts({ learningLanguage: 'ko', tag: 'a&b', limit: 5 }),
      'GET',
      '/posts?limit=5&learningLanguage=ko&tag=a%26b',
      undefined,
      200,
      page,
    ],
    [
      'listPosts with every other filter',
      (c) => c.listPosts({ learningLanguage: 'pt-BR', kind: 'a&b', author: 'me' }),
      'GET',
      '/posts?learningLanguage=pt-BR&kind=a%26b&author=me',
      undefined,
      200,
      page,
    ],
    ['listPosts', (c) => c.listPosts(), 'GET', '/posts', undefined, 200, page],
    [
      'listPosts with a page',
      (c) => c.listPosts({ limit: 5, cursor: 'a+b/c=&d' }),
      'GET',
      '/posts?limit=5&cursor=a%2Bb%2Fc%3D%26d',
      undefined,
      200,
      page,
    ],
    [
      'listPosts with the cursor of the last page',
      (c) => c.listPosts({ cursor: null }),
      'GET',
      '/posts',
      undefined,
      200,
      { posts: [], nextCursor: null },
    ],
    [
      'deletePost',
      (c) => c.deletePost('p/1?x'),
      'DELETE',
      '/posts/p%2F1%3Fx',
      undefined,
      204,
      undefined,
    ],
    ['react', (c) => c.react('p/1'), 'PUT', '/posts/p%2F1/reaction', undefined, 200, reaction],
    [
      'undoReaction',
      (c) => c.undoReaction('p/1'),
      'DELETE',
      '/posts/p%2F1/reaction',
      undefined,
      200,
      reaction,
    ],
    [
      'reportPost',
      (c) => c.reportPost('p/1', 'spam'),
      'PUT',
      '/posts/p%2F1/report',
      { reason: 'spam' },
      204,
      undefined,
    ],
    ['listBlockedPeople', (c) => c.listBlockedPeople(), 'GET', '/blocks', undefined, 200, blocked],
    [
      'blockPerson',
      (c) => c.blockPerson('../me'),
      'PUT',
      '/blocks/..%2Fme',
      undefined,
      204,
      undefined,
    ],
    [
      'unblockPerson',
      (c) => c.unblockPerson('u#1'),
      'DELETE',
      '/blocks/u%231',
      undefined,
      204,
      undefined,
    ],
    ['deleteMyData', (c) => c.deleteMyData(), 'DELETE', '/me', undefined, 204, undefined],
  ])('%s', async (_name, call, method, path, body, status, answer) => {
    server.answer(status, answer);

    expect(await call(createClient())).toEqual(answer);
    expect(server.requests).toEqual([
      {
        method,
        url: `${API}${path}`,
        authorization: `Bearer ${TOKEN}`,
        contentType: body ? 'application/json' : undefined,
        body,
      },
    ]);
    expect(getToken.mock.calls).toEqual([[false]]);
  });

  it.each(['', '.', '..', '\ud83c'])('refuses the id %j without asking Ziririt', async (id) => {
    const client = createClient();
    for (const call of [
      client.getPost(id),
      client.deletePost(id),
      client.react(id),
      client.blockPerson(id),
    ]) {
      expect(await catchError(call)).toMatchObject({ code: 'invalid-request', status: null });
    }
    expect(server.requests).toEqual([]);
  });

  it('uses the fetch it was given', async () => {
    const ownFetch = vi.fn(async () => ({ status: 204, text: async () => '' }));
    await createClient({ fetch: ownFetch }).deleteMyData();
    expect(ownFetch).toHaveBeenCalledOnce();
    expect(server.requests).toEqual([]);
  });
});

describe('token', () => {
  it('tries once more with a new token after a 401', async () => {
    server.answer(401, errorBody('not-signed-in'));
    server.answer(200, post);

    expect(await createClient().sharePost(share)).toEqual(post);
    expect(getToken.mock.calls).toEqual([[false], [true]]);
    expect(server.requests.map((request) => [request.authorization, request.body])).toEqual([
      [`Bearer ${TOKEN}`, share],
      [`Bearer ${NEW_TOKEN}`, share],
    ]);
  });

  it('gives up after the second 401', async () => {
    server.answer(401, errorBody('not-signed-in'));
    server.answer(401, errorBody('not-signed-in', `Bad token ${NEW_TOKEN}`));

    expect(await catchError(createClient().deleteMyData())).toMatchObject({
      code: 'not-signed-in',
      status: 401,
      isRetryable: false,
      message: 'Bad token [token]',
    });
    expect(server.requests).toHaveLength(2);
  });

  it.each([null, '', `${TOKEN}\n`])('sends nothing with the token %j', async (token) => {
    getToken.mockResolvedValue(token);
    expect(await catchError(createClient().listPosts())).toMatchObject({
      code: 'not-signed-in',
      status: null,
    });
    expect(server.requests).toEqual([]);
    expect(getToken).toHaveBeenCalledOnce();
  });

  it.each([
    [{ code: 'auth/network-request-failed' }, 'network', true],
    [{ code: 'auth/user-disabled' }, 'not-signed-in', false],
    [{}, 'not-signed-in', false],
  ])('explains a getToken that fails with %j', async (details, code, isRetryable) => {
    getToken.mockRejectedValue(Object.assign(new Error(`Failed for ${TOKEN}`), details));
    expect(await catchError(createClient().listPosts())).toMatchObject({
      code,
      status: null,
      isRetryable,
    });
  });
});

describe('errors', () => {
  const STATUS = {
    'invalid-request': 400,
    'not-signed-in': 401,
    'account-required': 403,
    blocked: 403,
    'not-found': 404,
    'deletion-in-progress': 409,
    'server-error': 500,
  };

  it.each(PARTNER_ERROR_CODES)('passes on %s', async (code) => {
    const status = STATUS[code];
    server.answer(status, errorBody(code, `Why: ${code}`));
    if (status === 401) server.answer(status, errorBody(code, `Why: ${code}`));

    expect(await catchError(createClient().react('post-1'))).toMatchObject({
      name: 'ZiriritError',
      message: `Why: ${code}`,
      code,
      status,
      isRetryable: code === 'deletion-in-progress' || code === 'server-error',
    });
    expect(server.requests).toHaveLength(status === 401 ? 2 : 1);
  });

  it.each([
    [200, true],
    [404, false],
    [429, true],
    [502, true],
  ])('calls a page of HTML with %i a server-error', async (status, isRetryable) => {
    const client = createClient();
    for (const call of [() => client.listPosts(), () => client.deleteMyData()]) {
      server.answerHtml(status);
      expect(await catchError(call())).toMatchObject({ code: 'server-error', status, isRetryable });
    }
    expect(server.requests).toHaveLength(2);
  });

  it.each([
    [200, null],
    [200, { something: 'else' }],
    [400, { error: 'text' }],
    [400, errorBody('a-code-from-the-future')],
  ])('calls the JSON of another service a server-error: %i %j', async (status, body) => {
    const client = createClient();
    const calls = [
      () => client.sharePost(share),
      () => client.getPost('post-1'),
      () => client.listPosts(),
      () => client.react('post-1'),
      () => client.listBlockedPeople(),
    ];
    for (const call of calls) {
      server.answer(status, body);
      expect(await catchError(call())).toMatchObject({ code: 'server-error', status });
    }
  });

  it('is a network error when nothing listens', async () => {
    await server.stop();
    expect(await catchError(createClient().listPosts())).toMatchObject({
      code: 'network',
      status: null,
      isRetryable: true,
    });
  });

  it('is a network error when the connection breaks in the middle of the answer', async () => {
    server.answerWith((response) => {
      response.writeHead(200, { 'Content-Length': '1000' });
      response.write('{"posts":', () => response.destroy());
    });
    expect(await catchError(createClient().listPosts())).toMatchObject({ code: 'network' });
  });

  it('leaves out what fetch says, which can be the token', async () => {
    const quotingFetch = async (_url: string, init: { headers: Record<string, string> }) => {
      throw new TypeError(`Invalid header ${init.headers.Authorization}`);
    };
    expect(await catchError(createClient({ fetch: quotingFetch }).listPosts())).toMatchObject({
      code: 'network',
    });
  });

  it('writes nothing to the console', async () => {
    const methods = ['log', 'info', 'warn', 'error', 'debug'] as const;
    const spies = methods.map((method) => vi.spyOn(console, method));
    server.answer(500, errorBody('server-error'));
    await catchError(createClient().listPosts());
    for (const spy of spies) {
      expect(spy).not.toHaveBeenCalled();
      spy.mockRestore();
    }
  });
});

describe('timeout', () => {
  const timedOut = { code: 'timeout', status: null, isRetryable: true };
  const never = new Promise<never>(() => {});

  it('stops waiting for an answer and closes the connection', async () => {
    const closed = new Promise<void>((resolve) => {
      server.answerWith((response) => response.on('close', resolve));
    });
    expect(await catchError(createClient({ timeoutMs: 100 }).listPosts())).toMatchObject(timedOut);
    await closed;
    expect(server.requests).toHaveLength(1);
  });

  it('stops waiting for the rest of an answer', async () => {
    server.answerWith((response) => {
      response.writeHead(200);
      response.write('{"posts":');
    });
    expect(await catchError(createClient({ timeoutMs: 100 }).listPosts())).toMatchObject(timedOut);
  });

  it('stops waiting for a fetch that ignores the signal', async () => {
    const client = createClient({ timeoutMs: 50, fetch: () => never });
    expect(await catchError(client.listPosts())).toMatchObject(timedOut);
  });

  it('sends nothing when the token comes too late', async () => {
    let giveToken = (_token: string): void => {};
    getToken.mockReturnValue(new Promise((resolve) => (giveToken = resolve)));

    const client = createClient({ timeoutMs: 50 });
    expect(await catchError(client.sharePost(share))).toMatchObject(timedOut);

    giveToken(TOKEN);
    await new Promise((resolve) => setTimeout(resolve, 50));
    expect(server.requests).toEqual([]);
  });

  it.each([0, -1, NaN, Infinity])('refuses a timeout of %d', (timeoutMs) => {
    expect(() => createClient({ timeoutMs })).toThrow(ZiriritError);
  });
});

describe('baseUrl', () => {
  it.each([
    'https://api.example.com',
    'https://api.example.com:8443/ziririt',
    'http://localhost:8080',
    'http://127.0.0.1:8080',
    'http://[::1]:8080',
    'http://10.0.2.2:8080',
    'http://172.16.0.1',
    'http://172.31.255.255',
    'http://192.168.0.12:8080',
  ])('takes %s', (baseUrl) => {
    expect(() => createClient({ baseUrl })).not.toThrow();
  });

  it.each([
    '',
    'api.example.com',
    'ftp://api.example.com',
    'http://api.example.com',
    'http://localhost.example.com',
    'http://10.0.2.2.example.com',
    'http://localhost@example.com',
    'http://localhost:80@example.com',
    'http://localhost\\@example.com',
    'https://api.example.com?x=1',
    'https://api.example.com/#x',
    'http://8.8.8.8',
    'http://010.0.0.1',
    'http://10.0.0.999',
    'http://172.15.0.1',
    'http://172.32.0.1',
    'http://192.169.0.1',
  ])('refuses %j', (baseUrl) => {
    expect(() => createClient({ baseUrl })).toThrow(ZiriritError);
  });

  it('may end with slashes', async () => {
    server.answer(204);
    await createClient({ baseUrl: `${server.baseUrl}//` }).deleteMyData();
    expect(server.requests[0]?.url).toBe(`${API}/me`);
  });
});

describe('createShareId', () => {
  it('makes ids that fit the contract and differ', () => {
    const { createShareId } = createClient();
    const ids = Array.from({ length: 10_000 }, createShareId);
    for (const id of ids) expect(id).toMatch(/^[A-Za-z0-9_-]{1,64}$/);
    expect(new Set(ids).size).toBe(ids.length);
  });
});
