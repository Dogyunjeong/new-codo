const SHARE_ID_CHARACTERS = 'abcdefghijklmnopqrstuvwxyz0123456789';
const RANDOM_LENGTH = 16;

/**
 * An id for one milestone: the time and 16 random characters. It only has to be unique
 * among one learner's milestones and is no secret, so Math.random is enough.
 */
export const createShareId = (): string => {
  let random = '';
  for (let i = 0; i < RANDOM_LENGTH; i += 1) {
    random += SHARE_ID_CHARACTERS[Math.floor(Math.random() * SHARE_ID_CHARACTERS.length)];
  }
  return `${Date.now().toString(36)}-${random}`;
};
