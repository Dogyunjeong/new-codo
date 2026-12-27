// Firestore's REST address names the type of every value, for example
// { stringValue: 'text' }. These functions turn plain data into that form and back.

type FirestoreValue = Record<string, unknown>;
type FirestoreFields = Record<string, FirestoreValue>;

const encodeValue = (value: unknown): FirestoreValue => {
  if (value === null) {
    return { nullValue: null };
  }

  if (typeof value === 'string') {
    return { stringValue: value };
  }

  if (typeof value === 'boolean') {
    return { booleanValue: value };
  }

  if (typeof value === 'number') {
    return { integerValue: String(value) };
  }

  if (value instanceof Date) {
    return { timestampValue: value.toISOString() };
  }

  if (Array.isArray(value)) {
    return { arrayValue: { values: value.map(encodeValue) } };
  }

  return { mapValue: { fields: encodeFields(value as Record<string, unknown>) } };
};

export const encodeFields = (data: Record<string, unknown>): FirestoreFields =>
  Object.fromEntries(Object.entries(data).map(([name, value]) => [name, encodeValue(value)]));

const decodeValue = (value: FirestoreValue): unknown => {
  const [[type, content]] = Object.entries(value);

  if (type === 'integerValue') {
    return Number(content);
  }

  if (type === 'arrayValue') {
    return ((content as { values?: FirestoreValue[] }).values ?? []).map(decodeValue);
  }

  if (type === 'mapValue') {
    return decodeFields((content as { fields?: FirestoreFields }).fields);
  }

  return content;
};

export const decodeFields = (fields: FirestoreFields = {}): Record<string, unknown> =>
  Object.fromEntries(Object.entries(fields).map(([name, value]) => [name, decodeValue(value)]));
