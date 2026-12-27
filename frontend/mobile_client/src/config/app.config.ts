/** The rules an account's fields must follow before they are sent to the server. */
export const VALIDATION_RULES = {
  EMAIL_REGEX: /^[^\s@]+@[^\s@]+\.[^\s@]+$/,
  PASSWORD_MIN_LENGTH: 8,
  USERNAME_MIN_LENGTH: 3,
  USERNAME_MAX_LENGTH: 30,
  USERNAME_REGEX: /^[a-zA-Z0-9_]+$/,
  NAME_MIN_LENGTH: 1,
  NAME_MAX_LENGTH: 50,
} as const;
