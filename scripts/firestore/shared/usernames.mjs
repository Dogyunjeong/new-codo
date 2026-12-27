import { createRequire } from 'node:module';

// The same rules as usernameText.mts and usernameGenerator.mts in
// packages/shared-api-controllers/src/firestore and Username.type.mts in
// packages/shared-types, which plain Node cannot import. Change them together.
// The words are read from the same file as the app.
const { moods, looks, things } = createRequire(import.meta.url)(
  '../../../packages/shared-api-controllers/src/firestore/usernameWords.json',
);

const RESERVED_USERNAMES = [
  'admin',
  'administrator',
  'herojourney',
  'moderator',
  'official',
  'support',
  'ziririt',
];
const ALLOWED_USERNAME = /^[a-z0-9_]{3,30}$/;

// Firestore keeps document ids of this form for itself.
const FIRESTORE_OWN_ID = /^__.*__$/;

/** The form in which a username is stored. Empty for anything that is not text. */
export const normalizeUsername = (username) => {
  if (typeof username !== 'string') {
    return '';
  }

  return username.trim().replace(/^@/, '').toLowerCase();
};

/** Whether a normalized username may be used. */
export const isUsernameValid = (username) =>
  ALLOWED_USERNAME.test(username) &&
  !FIRESTORE_OWN_ID.test(username) &&
  !RESERVED_USERNAMES.includes(username);

const pickWord = (words) => words[Math.floor(Math.random() * words.length)];

/** A made-up name like 'brave_little_comet'. */
export const generateUsername = () => [moods, looks, things].map(pickWord).join('_');
