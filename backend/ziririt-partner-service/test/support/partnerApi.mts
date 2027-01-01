import { randomUUID } from 'node:crypto';
import { PARTNER_API_PREFIX, type PartnerPost } from '@base/shared-types';
import type { FastifyInstance } from 'fastify';
import { buildApp } from '../../src/app.mts';
import { toUserId } from '../../src/ids.mts';
import { createLearnerIdentification } from '../../src/login.mts';
import { createSignedTokenReader } from '../../src/loginTokens.mts';
import type { PartnerContext } from '../../src/partnerContext.mts';
import { getTestDb } from './emulator.mts';
import { PROJECT_ID, signToken, testKeys, toClaims } from './tokens.mts';

export const identifyTestLearner = createLearnerIdentification(
  createSignedTokenReader(testKeys),
  new Map([[PROJECT_ID, 'woojoolearn']]),
);

export const createTestApp = (
  options: Partial<Parameters<typeof buildApp>[0]> = {},
): FastifyInstance =>
  buildApp({ db: getTestDb(), identifyLearner: identifyTestLearner, ...options });

type Method = 'GET' | 'POST' | 'PUT' | 'DELETE';

interface ApiAnswer {
  status: number;
  // Each test checks what it holds.
  body: any;
}

/** A body that is text is sent as it is, for JSON that no object turns into. */
export const callApi = async (
  app: FastifyInstance,
  token: string | null,
  [method, path, body]: [method: Method, path: string, body?: object | string],
): Promise<ApiAnswer> => {
  const response = await app.inject({
    method,
    url: `${PARTNER_API_PREFIX}${path}`,
    headers: {
      ...(token !== null && { authorization: `Bearer ${token}` }),
      ...(typeof body === 'string' && { 'content-type': 'application/json' }),
    },
    payload: body,
  });

  return { status: response.statusCode, body: response.body ? response.json() : null };
};

export interface SignedInLearner extends PartnerContext {
  userId: string;
  partnerUserId: string;
  token: string;
  call: (method: Method, path: string, body?: object | string) => Promise<ApiAnswer>;
}

/** Somebody who signed in to Woojoolearn, and calls the service with the token they got. */
export const signIn = async (app: FastifyInstance): Promise<SignedInLearner> => {
  const partnerUserId = randomUUID();
  const token = await signToken(toClaims(partnerUserId));
  const userId = toUserId('woojoolearn', partnerUserId);

  return {
    db: getTestDb(),
    learner: { userId, source: 'woojoolearn' },
    userId,
    partnerUserId,
    token,
    call: (...request) => callApi(app, token, request),
  };
};

export const shareRequest = (overrides: Record<string, unknown> = {}) => ({
  shareId: randomUUID(),
  content: 'I can read Hangul now!',
  learningLanguage: 'ko',
  ...overrides,
});

/** Throws unless it was shared. */
export const share = async (
  learner: SignedInLearner,
  overrides: Record<string, unknown> = {},
): Promise<PartnerPost> => {
  const { status, body } = await learner.call('POST', '/posts', shareRequest(overrides));

  if (status !== 200) {
    throw new Error(`Sharing gave ${status}: ${JSON.stringify(body)}`);
  }

  return body;
};
