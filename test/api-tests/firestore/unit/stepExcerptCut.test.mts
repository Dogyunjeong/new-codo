import { toInspirationExcerpt } from '@base/shared-api-controllers/inspiration-excerpt';
import { describe, expect, it } from 'vitest';

const LIMIT = 120;

describe('toInspirationExcerpt', () => {
  it('keeps a short text', () => {
    expect(toInspirationExcerpt('a'.repeat(LIMIT))).toBe('a'.repeat(LIMIT));
  });

  it('leaves out a word that does not fit', () => {
    const fitting = 'a'.repeat(LIMIT - 5);

    expect(toInspirationExcerpt(`${fitting}, however`)).toBe(`${fitting}…`);
  });

  it('keeps a last word that just fits', () => {
    const fitting = `${'a'.repeat(LIMIT - 4)} end`;

    expect(toInspirationExcerpt(`${fitting} of it`)).toBe(`${fitting}…`);
  });

  it('cuts through a word that is all there is', () => {
    expect(toInspirationExcerpt('a'.repeat(LIMIT + 1))).toBe(`${'a'.repeat(LIMIT)}…`);
  });
});
