import { describe, expect, it } from 'vitest';
import { createPost, getTestDb } from './support/emulator.mts';
import { createTestApp, shareRequest, signIn } from './support/partnerApi.mts';
import { readEverythingOf } from './support/stored.mts';

const app = createTestApp();

const INVALID = {
  status: 400,
  body: { error: { code: 'invalid-request', message: expect.any(String) } },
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
    ['content with half of an emoji', shareRequest({ content: 'Done 🎉'.slice(0, -1) })],
    ['no language', shareRequest({ learningLanguage: undefined })],
    ['an empty language', shareRequest({ learningLanguage: '' })],
    ['the name of a language', shareRequest({ learningLanguage: 'Korean' })],
    ['a language that does not exist', shareRequest({ learningLanguage: 'xx' })],
    ['a code for several languages', shareRequest({ learningLanguage: 'mul' })],
    ['a language with other settings', shareRequest({ learningLanguage: 'ko-u-ca-buddhist' })],
    ['an empty name', shareRequest({ displayName: '' })],
    ['a name of spaces', shareRequest({ displayName: '  ' })],
    ['no name as null', shareRequest({ displayName: null })],
    ['a name that is too long', shareRequest({ displayName: 'a'.repeat(51) })],
    ['a source', shareRequest({ source: 'woojoolearn' })],
    ['another person', shareRequest({ userId: 'somebody' })],
  ])('%s', async (_name, body) => {
    const mina = await signIn(app);

    expect(await mina.call('POST', '/posts', body)).toEqual(INVALID);
    expect(await readEverythingOf(mina.userId)).toEqual({});
  });

  it('nothing at the limits', async () => {
    const mina = await signIn(app);
    const request = shareRequest({
      shareId: 'aZ09-_'.padEnd(64, 'x'),
      content: ` ${'가'.repeat(500)} `,
      displayName: ` ${'나'.repeat(50)} `,
      learningLanguage: 'zh-hant',
    });

    expect(await mina.call('POST', '/posts', request)).toMatchObject({
      status: 200,
      body: {
        content: '가'.repeat(500),
        author: { displayName: '나'.repeat(50) },
        learningLanguage: 'zh-Hant',
      },
    });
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
  ['DELETE', '/posts/a%2Fb'],
  ['PUT', '/posts/a%2Flikes%2Fb/reaction'],
  ['DELETE', '/posts/__id__/reaction'],
  ['PUT', '/blocks/a%2Fb'],
  ['DELETE', '/blocks/a.b'],
] as const)('%s %s is refused, because no document can have that id', async (method, path) => {
  const mina = await signIn(app);
  expect(await mina.call(method, path)).toEqual(INVALID);
});
