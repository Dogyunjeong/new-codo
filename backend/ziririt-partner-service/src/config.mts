import type { PostSource } from '@base/shared-types';

export interface Config {
  port: number;
  /** The Firebase project of Ziririt, which everything is stored in. */
  ziriritProjectId: string;
  /** The Firebase projects whose users may come in, and the partner app each belongs to. */
  partnerProjects: PartnerProjects;
  areUnsignedTokensAllowed: boolean;
}

/** By Firebase project id. */
export type PartnerProjects = ReadonlyMap<string, PostSource>;

type Environment = Record<string, string | undefined>;

const DEFAULT_PORT = 4105;

const readPort = (env: Environment): number => {
  const port = Number(env.PORT || DEFAULT_PORT);

  if (!Number.isInteger(port) || port < 0 || port > 65_535) {
    throw new Error('PORT must be a port number');
  }

  return port;
};

const readRequired = (env: Environment, name: string): string => {
  const value = env[name]?.trim();

  if (!value) {
    throw new Error(`${name} must be set`);
  }

  return value;
};

/**
 * The Auth emulator does not sign its tokens, so with this setting anybody can come in as
 * anybody. It must never work where real people or real data are.
 */
const assertOnlyEmulatorsAreUsed = (env: Environment, projectIds: string[]): void => {
  if (env.NODE_ENV === 'production') {
    throw new Error('ALLOW_UNSIGNED_TOKENS cannot be used when NODE_ENV is production');
  }

  if (!env.FIRESTORE_EMULATOR_HOST) {
    throw new Error('ALLOW_UNSIGNED_TOKENS works only with FIRESTORE_EMULATOR_HOST');
  }

  if (!projectIds.every((projectId) => projectId.startsWith('demo-'))) {
    throw new Error('ALLOW_UNSIGNED_TOKENS works only with project ids that start with "demo-"');
  }
};

/** The only place that reads settings. Throws when one is missing or not safe. */
export const readConfig = (env: Environment): Config => {
  const ziriritProjectId = readRequired(env, 'ZIRIRIT_PROJECT_ID');
  const woojoolearnProjectId = readRequired(env, 'WOOJOOLEARN_PROJECT_ID');
  const areUnsignedTokensAllowed = env.ALLOW_UNSIGNED_TOKENS === 'true';

  if (areUnsignedTokensAllowed) {
    assertOnlyEmulatorsAreUsed(env, [ziriritProjectId, woojoolearnProjectId]);
  }

  return {
    port: readPort(env),
    ziriritProjectId,
    partnerProjects: new Map([[woojoolearnProjectId, 'woojoolearn']]),
    areUnsignedTokensAllowed,
  };
};
