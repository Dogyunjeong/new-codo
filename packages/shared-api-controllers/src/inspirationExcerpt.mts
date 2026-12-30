const INSPIRATION_EXCERPT_LENGTH = 120;

/** Without the last word when the cut went through it, unless that word is all there is. */
const withoutHalfWord = (content: string): string => {
  const excerpt = content.slice(0, INSPIRATION_EXCERPT_LENGTH);

  if (/\s/.test(content.charAt(INSPIRATION_EXCERPT_LENGTH))) {
    return excerpt;
  }

  return excerpt.replace(/\s+\S*$/, '');
};

/** The start of a step's text, as the quote below a step that it inspired. */
export const toInspirationExcerpt = (content: string): string => {
  if (content.length <= INSPIRATION_EXCERPT_LENGTH) {
    return content;
  }

  return `${withoutHalfWord(content).replace(/[\s,;:]+$/, '')}…`;
};
