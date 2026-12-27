/** Limits of a username. Also enforced in firestore.rules. */
export const USERNAME_MIN_LENGTH = 3;
export const USERNAME_MAX_LENGTH = 30;

/** Names that would look official. Also enforced in firestore.rules. */
export const RESERVED_USERNAMES = [
  'admin',
  'administrator',
  'herojourney',
  'moderator',
  'official',
  'support',
  'ziririt',
];

/** 'own' is the name the user already has, 'reserved' one of RESERVED_USERNAMES. */
export type UsernameStatus = 'available' | 'own' | 'taken' | 'reserved' | 'invalid';

export interface UsernameCheck {
  /** The typed name in the form it is stored: trimmed, lowercase, without a leading '@'. */
  username: string;
  status: UsernameStatus;
}
