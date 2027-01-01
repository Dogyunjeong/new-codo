import { normalizeLanguageCode } from './languages.mts';
import { PartnerError } from './partnerContext.mts';

// Each of these takes what a request says and gives what the rest may rely on. They refuse
// everything else.

export type Fields = Record<string, unknown>;

export const refuse = (message: string): never => {
  throw new PartnerError('invalid-request', message);
};

export const isObject = (value: unknown): value is Fields =>
  typeof value === 'object' && value !== null && !Array.isArray(value);

/** Firestore cannot store half of an emoji. */
export const isStorableText = (value: unknown): value is string =>
  typeof value === 'string' && value.isWellFormed();

/** A field that is not known is refused too, so nobody thinks that it does something. */
export const readFields = (value: unknown, name: string, fieldNames: string[]): Fields => {
  if (!isObject(value)) {
    return refuse(`${name} must be a JSON object`);
  }

  if (Object.keys(value).some((fieldName) => !fieldNames.includes(fieldName))) {
    return refuse(`${name} may only have: ${fieldNames.join(', ')}`);
  }

  return value;
};

/** Undefined for a field that is left out. Null is not the same: `read` refuses it. */
export const readOptional = <T,>(
  fields: Fields,
  name: string,
  read: (value: unknown, name: string) => T,
): T | undefined => (fields[name] === undefined ? undefined : read(fields[name], name));

/** Without the spaces around it. */
export const readText = (value: unknown, name: string, maxLength: number): string => {
  const text = isStorableText(value) ? value.trim() : '';

  if (!text || text.length > maxLength) {
    return refuse(`${name} must be text of 1 to ${maxLength} characters`);
  }

  return text;
};

/** What the partner app calls something of its own. */
export const readSlug = (value: unknown, name: string): string => {
  if (typeof value !== 'string' || !/^[a-z\d-]{1,40}$/.test(value)) {
    return refuse(`${name} must be 1 to 40 lowercase letters, digits or '-'`);
  }

  return value;
};

export const readOneOf = <T extends string>(
  value: unknown,
  name: string,
  knownValues: readonly T[],
): T =>
  knownValues.find((knownValue) => knownValue === value) ??
  refuse(`${name} must be one of: ${knownValues.join(', ')}`);

/** Always gives the same code for the same language, so that what is stored can be found. */
export const readLearningLanguage = (value: unknown): string => {
  const languageCode = typeof value === 'string' ? normalizeLanguageCode(value) : null;

  return languageCode ?? refuse("learningLanguage must be the code of a language, such as 'ko'");
};
