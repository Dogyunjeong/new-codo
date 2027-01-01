import type { PostSource } from '@base/shared-types';
import { errors, type JWTPayload } from 'jose';
import type { PartnerProjects } from './config.mts';
import { toUserId } from './ids.mts';
import type { ReadToken } from './loginTokens.mts';
import { PartnerError, type Learner } from './partnerContext.mts';

/** Finds out who sent a request from its `Authorization` header. */
export type IdentifyLearner = (authorization: string | undefined) => Promise<Learner>;

/** The log gets the reason, which never holds a part of the token. The partner app does not. */
export class LoginRefusedError extends PartnerError {
  constructor(public readonly reason: string) {
    super('not-signed-in', 'The login token is missing or not valid');
  }
}

// The clocks of Google and of this server can differ a little.
const CLOCK_TOLERANCE_SECONDS = 30;

/** With these, the keys of Google could not be loaded. They say nothing about the token. */
const KEY_LOADING_ERROR_CODES = [errors.JOSEError, errors.JWKSTimeout, errors.JWKSInvalid].map(
  ({ code }) => code,
);

const isAboutToken = (error: unknown): error is errors.JOSEError =>
  error instanceof errors.JOSEError && !KEY_LOADING_ERROR_CODES.includes(error.code);

const toRefusal = (error: errors.JOSEError): LoginRefusedError => {
  const claim = error instanceof errors.JWTClaimValidationFailed ? ` (${error.claim})` : '';
  return new LoginRefusedError(`${error.code}${claim}`);
};

const readBearerToken = (authorization: string | undefined): string => {
  const [, token] = /^Bearer (\S+)$/i.exec(authorization ?? '') ?? [];

  if (!token) {
    throw new LoginRefusedError('no token');
  }

  return token;
};

const toIssuer = (projectId: string): string => `https://securetoken.google.com/${projectId}`;

/** Checks that issuer and audience name the same project, which jose does not. */
const findSource = (
  { aud, iss }: JWTPayload,
  partnerProjects: PartnerProjects,
): PostSource | undefined => {
  if (typeof aud !== 'string' || iss !== toIssuer(aud)) {
    return undefined;
  }

  return partnerProjects.get(aud);
};

const isInThePast = (seconds: unknown): boolean =>
  typeof seconds === 'number' && seconds <= Date.now() / 1000 + CLOCK_TOLERANCE_SECONDS;

const readProvider = ({ firebase }: JWTPayload): unknown =>
  (firebase as { sign_in_provider?: unknown } | null | undefined)?.sign_in_provider;

/** From the claims of a genuine token. Throws for guests and for anything Firebase would not say. */
const toLearner = (claims: JWTPayload, partnerProjects: PartnerProjects): Learner => {
  const source = findSource(claims, partnerProjects);
  const provider = readProvider(claims);

  if (!source) {
    throw new LoginRefusedError('other project');
  }

  if (!isInThePast(claims.auth_time)) {
    throw new LoginRefusedError('no time of signing in');
  }

  if (typeof claims.sub !== 'string' || !claims.sub || typeof provider !== 'string') {
    throw new LoginRefusedError('no user');
  }

  if (provider === 'anonymous') {
    throw new PartnerError('account-required', 'A guest needs an account for this');
  }

  return { userId: toUserId(source, claims.sub), source };
};

export const createLearnerIdentification = (
  readToken: ReadToken,
  partnerProjects: PartnerProjects,
): IdentifyLearner => {
  const projectIds = [...partnerProjects.keys()];
  const rules = {
    audience: projectIds,
    issuer: projectIds.map(toIssuer),
    requiredClaims: ['exp'],
    // As long as Firebase lets one live. It also refuses tokens from the future.
    maxTokenAge: '1h',
    clockTolerance: CLOCK_TOLERANCE_SECONDS,
  };

  return async (authorization) => {
    const token = readBearerToken(authorization);

    try {
      return toLearner(await readToken(token, rules), partnerProjects);
    } catch (error) {
      throw isAboutToken(error) ? toRefusal(error) : error;
    }
  };
};
