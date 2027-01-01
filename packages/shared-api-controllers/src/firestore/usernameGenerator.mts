import usernameWords from './usernameWords.json';

/** Like Math.random: at least 0 and below 1. */
export type RandomSource = () => number;

const MAX_ATTEMPTS = 20;

const pickWord = (words: string[], random: RandomSource): string =>
  words[Math.floor(random() * words.length)];

/**
 * A made-up name like 'brave_little_comet'. The longest word of each list
 * together stay within USERNAME_MAX_LENGTH; keep it so when adding words.
 */
export const generateUsername = (random: RandomSource = Math.random): string => {
  const { moods, looks, things } = usernameWords;
  return [moods, looks, things].map((words) => pickWord(words, random)).join('_');
};

/** Makes up names until one is free. */
export const findFreeUsername = async (
  isTaken: (username: string) => Promise<boolean>,
  random: RandomSource = Math.random,
  attempt = 1,
): Promise<string> => {
  const username = generateUsername(random);

  if (!(await isTaken(username))) {
    return username;
  }

  if (attempt === MAX_ATTEMPTS) {
    throw new Error('No free username found');
  }

  return findFreeUsername(isTaken, random, attempt + 1);
};
