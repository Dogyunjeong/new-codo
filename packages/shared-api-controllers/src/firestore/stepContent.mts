import { STEP_CONTENT_MAX_LENGTH } from './types.mts';

const INSPIRATION_EXCERPT_LENGTH = 120;

/** Trim the text of a step or comment and refuse it when it is too long. */
export const toValidContent = (content: string): string => {
  const trimmedContent = content.trim();

  if (trimmedContent.length > STEP_CONTENT_MAX_LENGTH) {
    throw new Error(`Content is longer than ${STEP_CONTENT_MAX_LENGTH} characters`);
  }

  return trimmedContent;
};

/** Accept 'example.com' as typed by hand, and refuse anything that is not a web link. */
export const toValidLinkUrl = (linkUrl: string | undefined): string | undefined => {
  const trimmedLinkUrl = linkUrl?.trim();

  if (!trimmedLinkUrl) {
    return undefined;
  }

  if (/^https?:\/\/\S+$/i.test(trimmedLinkUrl)) {
    return trimmedLinkUrl.replace(/^https?/i, (scheme) => scheme.toLowerCase());
  }

  if (/^[\w-]+(\.[\w-]+)+([/?#]\S*)?$/.test(trimmedLinkUrl)) {
    return `https://${trimmedLinkUrl}`;
  }

  throw new Error('Link is not a web address');
};

export const toInspirationExcerpt = (content: string): string => {
  if (content.length <= INSPIRATION_EXCERPT_LENGTH) {
    return content;
  }

  return `${content.slice(0, INSPIRATION_EXCERPT_LENGTH).trimEnd()}…`;
};
