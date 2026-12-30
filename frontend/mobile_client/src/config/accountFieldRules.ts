import { USERNAME_MAX_LENGTH, USERNAME_MIN_LENGTH } from '@base/shared-types';

/** The rules an account's fields must follow before they are sent to the server. */
export const ACCOUNT_FIELD_RULES = {
  EMAIL_REGEX: /^[^\s@]+@[^\s@]+\.[^\s@]+$/,
  PASSWORD_MIN_LENGTH: 8,
  USERNAME_MIN_LENGTH,
  USERNAME_MAX_LENGTH,
  USERNAME_REGEX: /^[a-zA-Z0-9_]+$/,
  NAME_MIN_LENGTH: 1,
  NAME_MAX_LENGTH: 50,
} as const;
