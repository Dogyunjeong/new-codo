/** The form in which names and titles are stored and searched. */
export const toSearchKey = (text: string): string => text.trim().toLowerCase();

/** The last string that still starts with the given prefix, in Firestore order. */
export const lastKeyWithPrefix = (prefix: string): string => `${prefix}\uf8ff`;

/** Turn 'Morning Run' or '#MorningRun' into the stored form '#morningrun'. */
export const toHashtag = (text: string): string =>
  `#${text.toLowerCase().replace(/[\s#]/g, '')}`;

export const normalizeHashtags = (hashtags: string[]): string[] => {
  const normalizedHashtags = hashtags.map(toHashtag).filter((hashtag) => hashtag !== '#');
  return [...new Set(normalizedHashtags)];
};
