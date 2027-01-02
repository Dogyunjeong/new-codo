import {
  PARTNER_DATA_MAX_FIELDS,
  PARTNER_DATA_MAX_LENGTH,
  PARTNER_TAGS_MAX_COUNT,
} from '@base/shared-types';
import { describe, expect, it } from 'vitest';
import { createPost, getTestDb } from './support/emulator.mts';
import { createTestApp, share, shareRequest, signIn } from './support/partnerApi.mts';
import { readEverythingOf, readStored } from './support/stored.mts';

const app = createTestApp();

const INVALID = {
  status: 400,
  body: { error: { code: 'invalid-request', message: expect.any(String) } },
};

const expectRefusedShare = async (body: object | string | undefined): Promise<void> => {
  const mina = await signIn(app);

  expect(await mina.call('POST', '/posts', body)).toEqual(INVALID);
  expect(await readEverythingOf(mina.userId)).toEqual({});
};

const HALF_EMOJI = '🎉'.slice(0, 1);
const JOURNEY = { key: 'streaks', title: 'My streaks', category: 'health' };

const createData = (fieldsCount: number): Record<string, string> =>
  Object.fromEntries(
    Array.from({ length: fieldsCount }, (_, index) => [`field_${index}_`.padEnd(40, 'x'), '']),
  );

/** Each as long as it may be. */
const createTags = (count: number): string[] =>
  Array.from({ length: count }, (_, index) => `az09-${index}`.padEnd(40, 'x'));

/** As many fields as there may be, with names as long as they may be. */
const createDataOfLength = (length: number): Record<string, string> => {
  const data = createData(PARTNER_DATA_MAX_FIELDS);
  const [firstName] = Object.keys(data);

  return { ...data, [firstName]: '가'.repeat(length - JSON.stringify(data).length) };
};

describe('sharing refuses', () => {
  it.each<[string, object | undefined]>([
    ['no body', undefined],
    ['a list', [shareRequest()]],
    ['no share id', shareRequest({ shareId: undefined })],
    ['an empty share id', shareRequest({ shareId: '' })],
    ['a share id that is a number', shareRequest({ shareId: 12 })],
    ['a share id that is too long', shareRequest({ shareId: 'a'.repeat(65) })],
    ['a share id with a slash', shareRequest({ shareId: 'a/b' })],
    ['a share id with a line break', shareRequest({ shareId: 'level-1\n' })],
    ['no content', shareRequest({ content: undefined })],
    ['content of spaces', shareRequest({ content: ' \n ' })],
    ['content that is too long', shareRequest({ content: 'a'.repeat(501) })],
    ['content that is not text', shareRequest({ content: ['Hello'] })],
    ['content with half of an emoji', shareRequest({ content: `Done ${HALF_EMOJI}` })],
    ['an empty language', shareRequest({ learningLanguage: '' })],
    ['no language as null', shareRequest({ learningLanguage: null })],
    ['a language in a list', shareRequest({ learningLanguage: ['ko'] })],
    ['the name of a language', shareRequest({ learningLanguage: 'Korean' })],
    ['a language that does not exist', shareRequest({ learningLanguage: 'xx' })],
    ['a code for several languages', shareRequest({ learningLanguage: 'mul' })],
    ['a language with other settings', shareRequest({ learningLanguage: 'ko-u-ca-buddhist' })],
    ['a wrong language with a journey', shareRequest({ learningLanguage: 'xx', journey: JOURNEY })],
    ['neither a language nor a journey', shareRequest({ learningLanguage: undefined })],
    ['an empty name', shareRequest({ displayName: '' })],
    ['a name of spaces', shareRequest({ displayName: '  ' })],
    ['no name as null', shareRequest({ displayName: null })],
    ['a name that is too long', shareRequest({ displayName: 'a'.repeat(51) })],
    ['a source', shareRequest({ source: 'woojoolearn' })],
    ['another person', shareRequest({ userId: 'somebody' })],
    ['the name of a stored field', shareRequest({ partnerKind: 'streak' })],
    ['a privacy of its own', shareRequest({ isPrivate: false })],
    ['a community', shareRequest({ community: 'game' })],
    ['the community of the app', shareRequest({ journeyCommunity: 'language-learning' })],
  ])('%s', async (_name, body) => {
    await expectRefusedShare(body);
  });

  it.each<[string, unknown]>([
    ['that is null', null],
    ['that is only a key', 'streaks'],
    ['that is a list', [JOURNEY]],
    ['without anything', {}],
    ['without a key', { ...JOURNEY, key: undefined }],
    ['with an empty key', { ...JOURNEY, key: '' }],
    ['with a capital letter in its key', { ...JOURNEY, key: 'Streaks' }],
    ['with an underscore in its key', { ...JOURNEY, key: 'my_streaks' }],
    ['with a colon in its key', { ...JOURNEY, key: 'journey:ko' }],
    ['with a letter of another script in its key', { ...JOURNEY, key: '한글' }],
    ['with a line break after its key', { ...JOURNEY, key: 'streaks\n' }],
    ['with a key that is too long', { ...JOURNEY, key: 'a'.repeat(41) }],
    ['with a number as its key', { ...JOURNEY, key: 7 }],
    ['without a title', { ...JOURNEY, title: undefined }],
    ['with a title of spaces', { ...JOURNEY, title: ' \n ' }],
    ['with a title that is too long', { ...JOURNEY, title: 'a'.repeat(81) }],
    ['with a title that is not text', { ...JOURNEY, title: { en: 'My streaks' } }],
    ['with half of an emoji in its title', { ...JOURNEY, title: `Streaks ${HALF_EMOJI}` }],
    ['with an unknown category', { ...JOURNEY, category: 'languages' }],
    ['with null as its category', { ...JOURNEY, category: null }],
    ['with a name from every object as its category', { ...JOURNEY, category: 'constructor' }],
    ['with a field that does not exist', { ...JOURNEY, isPrivate: true }],
    ['with a community', { ...JOURNEY, community: 'language-learning' }],
  ])('a journey %s', async (_name, journey) => {
    await expectRefusedShare(shareRequest({ journey }));
  });

  it.each<[string, unknown]>([
    ['that is null', null],
    ['that is empty', ''],
    ['with a capital letter', 'Streak'],
    ['with a space', 'my streak'],
    ['with an underscore', 'my_streak'],
    ['with a line break', 'streak\n'],
    ['that is too long', 'a'.repeat(41)],
    ['that is a number', 7],
    ['that is a list', ['streak']],
  ])('a kind %s', async (_name, kind) => {
    await expectRefusedShare(shareRequest({ kind }));
  });

  it.each<[string, unknown]>([
    ['that are null', null],
    ['that are text', 'beginner'],
    ['that are an object', { 0: 'beginner', length: 1 }],
    ['with one too many', createTags(PARTNER_TAGS_MAX_COUNT + 1)],
    ['with one twice', ['beginner', '30-day-challenge', 'beginner']],
    ['with null in them', ['beginner', null]],
    ['with an empty one', ['beginner', '']],
    ['with a capital letter', ['Beginner']],
    ['with a space', ['30 day challenge']],
    ['with an underscore', ['30_day_challenge']],
    ['with a letter of another script', ['초급']],
    ['with a line break', ['beginner\n']],
    ['with one that is too long', ['a'.repeat(41)]],
    ['with a number', [30]],
    ['with a list', [['beginner']]],
  ])('tags %s', async (_name, tags) => {
    await expectRefusedShare(shareRequest({ tags }));
  });

  it.each<[string, unknown]>([
    ['null', null],
    ['text', 'true'],
    ['a number', 1],
  ])('%s in place of true or false', async (_name, isMilestone) => {
    await expectRefusedShare(shareRequest({ isMilestone }));
  });

  it.each<[string, unknown]>([
    ['that are null', null],
    ['that are text', '{"days":7}'],
    ['that are a list', [7]],
    ['that are an empty list', []],
    ['with an object in them', { course: { id: 'ko' } }],
    ['with a list in them', { days: [1, 2] }],
    ['with null in them', { days: null }],
    ['with half of an emoji in them', { course: HALF_EMOJI }],
    ['with one field too many', createData(PARTNER_DATA_MAX_FIELDS + 1)],
    ['that are one character too long', createDataOfLength(PARTNER_DATA_MAX_LENGTH + 1)],
    ['with characters that are too long in JSON', { note: '\n'.repeat(1000) }],
    ['with an empty name', { '': 7 }],
    ['with a name that is too long', { ['a'.repeat(41)]: 7 }],
    ['with a name that starts with a digit', { '7_days': true }],
    ['with a dash in a name', { 'days-in-a-row': 7 }],
    ['with a dot in a name', { 'streak.days': 7 }],
    ['with a space in a name', { 'my days': 7 }],
    ['with a line break in a name', { 'days\n': 7 }],
    ['with a letter of another script in a name', { días: 7 }],
    ['with a name that Firestore keeps for itself', { __name__: 'a' }],
    ['with two underscores before a name', { __days: 7 }],
    ['with two underscores as a name', { __: 7 }],
    ['with the constructor of every object', { constructor: 'a' }],
    ['with a method of every object', { toString: 'a' }],
    ['with another method of every object', { hasOwnProperty: true }],
    ['with a prototype', { prototype: 'a' }],
  ])('data %s', async (_name, data) => {
    await expectRefusedShare(shareRequest({ data }));
  });

  // No object in a test can turn into these.
  it.each([
    ['too large', '{"days":1e999}'],
    ['too far below zero', '{"days":-1e999}'],
    ['the prototype of an object', '{"__proto__":7}'],
    ['the prototype of an object, deeper', '{"__proto__":{"days":7}}'],
  ])('data in JSON with what is %s', async (_name, json) => {
    const body = JSON.stringify(shareRequest({ data: 'here' })).replace('"here"', json);
    await expectRefusedShare(body);
  });
});

describe('sharing takes', () => {
  it('everything at its limits', async () => {
    const mina = await signIn(app);
    const data = createDataOfLength(PARTNER_DATA_MAX_LENGTH);
    const kind = 'az09-'.padEnd(40, 'x');
    const tags = createTags(PARTNER_TAGS_MAX_COUNT);
    const post = await share(mina, {
      shareId: 'aZ09-_'.padEnd(64, 'x'),
      content: ` ${'가'.repeat(500)} `,
      displayName: ` ${'나'.repeat(50)} `,
      learningLanguage: 'zh-hant',
      journey: { key: 'az09-'.padEnd(40, 'x'), title: ` ${'다'.repeat(80)} ` },
      kind,
      tags,
      data,
    });

    expect(Object.keys(data)).toHaveLength(PARTNER_DATA_MAX_FIELDS);
    expect(JSON.stringify(data)).toHaveLength(PARTNER_DATA_MAX_LENGTH);
    expect(post).toMatchObject({
      content: '가'.repeat(500),
      author: { displayName: '나'.repeat(50) },
      learningLanguage: 'zh-Hant',
      journeyTitle: '다'.repeat(80),
      kind,
      tags,
      data,
    });
    expect(await readStored(`posts/${post.id}`)).toMatchObject({
      partnerKind: kind,
      partnerTags: tags,
      partnerData: data,
    });
  });

  it.each([
    ['nothing in them', {}],
    [
      'every sort of value',
      {
        course: 'ko-basics',
        note: '',
        line: 'Well\ndone "Mina" \\ 🔥 가\u0000',
        days: 7,
        none: 0,
        change: -0.25,
        largest: Number.MAX_VALUE,
        smallest: Number.MIN_VALUE,
        beyondSafe: 2 ** 53 + 2,
        isBest: true,
        isFirst: false,
      },
    ],
    [
      'the shortest and the oddest names',
      { _: 1, _a: 2, A: 3, a__: 4, a_1: 5, length: 6, then: 7 },
    ],
  ])('data with %s', async (_name, data) => {
    const mina = await signIn(app);
    const post = await share(mina, { data });

    expect(post.data).toStrictEqual(data);
    expect((await readStored(`posts/${post.id}`))?.partnerData).toStrictEqual(data);
    expect((await mina.call('GET', `/posts/${post.id}`)).body.data).toStrictEqual(data);
  });
});

describe('a report', () => {
  it.each<[string, object | undefined]>([
    ['without a body', undefined],
    ['without a reason', {}],
    ['with an unknown reason', { reason: 'boring' }],
    ['with more than a reason', { reason: 'spam', reporterId: 'somebody' }],
  ])('%s is refused', async (_name, body) => {
    const mina = await signIn(app);
    const { id } = await createPost();

    expect(await mina.call('PUT', `/posts/${id}/report`, body)).toEqual(INVALID);
    expect((await getTestDb().collection('reports').get()).empty).toBe(true);
  });
});

it.each([
  ['GET', '/posts/a%2Fb'],
  ['GET', '/posts/__id__'],
  ['DELETE', '/posts/a%2Fb'],
  ['PUT', '/posts/a%2Flikes%2Fb/reaction'],
  ['DELETE', '/posts/__id__/reaction'],
  ['PUT', '/blocks/a%2Fb'],
  ['DELETE', '/blocks/a.b'],
] as const)('%s %s is refused, because no document can have that id', async (method, path) => {
  const mina = await signIn(app);
  expect(await mina.call(method, path)).toEqual(INVALID);
});
