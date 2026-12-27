/**
 * Everything that ends a hashtag: spaces, punctuation, symbols and emoji. The
 * list says what is not allowed instead of using `\p{L}`, because a pattern that
 * Hermes cannot read stops the whole app from starting.
 */
const HASHTAG_END_CHARACTERS =
  '\\s!-\\/:-@\\[-\\^`{-~\\u00A1-\\u00BF\\u2000-\\u2BFF\\u3000-\\u303F\\uD800-\\uDFFF\\uFE00-\\uFE0F\\uFF01-\\uFF0F'

const HASHTAG_PATTERN = new RegExp(
  `(^|[${HASHTAG_END_CHARACTERS}])(#[^${HASHTAG_END_CHARACTERS}]+)`,
  'g'
)

/** `example.com/#top` and `&#39;` are a web address and a code, not hashtags. */
const CHARACTERS_BEFORE_NO_HASHTAG = ['/', '&']

const isOnlyNumber = (hashtag: string) => /^#\d+$/.test(hashtag)

/** Finds the hashtags as they were typed. Saving the step removes the doubles. */
export const extractHashtags = (content: string): string[] =>
  [...content.matchAll(HASHTAG_PATTERN)]
    .filter(([, characterBefore]) => !CHARACTERS_BEFORE_NO_HASHTAG.includes(characterBefore))
    .map(([, , hashtag]) => hashtag)
    .filter((hashtag) => !isOnlyNumber(hashtag))
