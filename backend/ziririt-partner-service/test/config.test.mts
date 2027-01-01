import { describe, expect, it } from 'vitest';
import { readConfig } from '../src/config.mts';

const LIVE = { ZIRIRIT_PROJECT_ID: 'ziririt-live', WOOJOOLEARN_PROJECT_ID: 'woojoolearn-live' };

const EMULATORS = {
  ZIRIRIT_PROJECT_ID: 'demo-ziririt',
  WOOJOOLEARN_PROJECT_ID: 'demo-woojoolearn',
  FIRESTORE_EMULATOR_HOST: '127.0.0.1:8085',
  ALLOW_UNSIGNED_TOKENS: 'true',
};

it('takes only signed tokens unless told otherwise', () => {
  expect(readConfig(LIVE)).toEqual({
    port: 4105,
    ziriritProjectId: 'ziririt-live',
    partnerProjects: new Map([['woojoolearn-live', 'woojoolearn']]),
    areUnsignedTokensAllowed: false,
  });
  expect(readConfig({ ...EMULATORS, ALLOW_UNSIGNED_TOKENS: 'yes' })).toMatchObject({
    areUnsignedTokensAllowed: false,
  });
});

it('listens on the port it is given', () => {
  expect(readConfig({ ...LIVE, PORT: '8080' }).port).toBe(8080);
  expect(() => readConfig({ ...LIVE, PORT: 'http' })).toThrow('PORT');
});

it.each(['ZIRIRIT_PROJECT_ID', 'WOOJOOLEARN_PROJECT_ID'])('does not start without %s', (name) => {
  expect(() => readConfig({ ...LIVE, [name]: undefined })).toThrow(name);
  expect(() => readConfig({ ...LIVE, [name]: ' ' })).toThrow(name);
});

describe('unsigned tokens', () => {
  it('are allowed with emulators only', () => {
    expect(readConfig(EMULATORS).areUnsignedTokensAllowed).toBe(true);
    expect(readConfig({ ...EMULATORS, NODE_ENV: 'development' }).areUnsignedTokensAllowed).toBe(
      true,
    );
  });

  it.each([
    ['in production', { NODE_ENV: 'production' }],
    ['without the Firestore emulator', { FIRESTORE_EMULATOR_HOST: undefined }],
    ['with an empty address of it', { FIRESTORE_EMULATOR_HOST: '' }],
    ['with a live project of Ziririt', { ZIRIRIT_PROJECT_ID: 'ziririt-live' }],
    ['with a live project of Woojoolearn', { WOOJOOLEARN_PROJECT_ID: 'woojoolearn-live' }],
  ])('stop the start %s', (_name, overrides) => {
    expect(() => readConfig({ ...EMULATORS, ...overrides })).toThrow('ALLOW_UNSIGNED_TOKENS');
  });
});
