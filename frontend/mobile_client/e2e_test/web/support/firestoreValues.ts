// Firestore's REST API wraps every value in its type, for example
// { stringValue: 'text' }. These functions turn plain data into that form and back.

export type StoredValue = string | number | boolean | null | Date | StoredValue[] | DocumentData;

export interface DocumentData {
  [field: string]: StoredValue;
}

type FirestoreValue = Record<string, unknown>;
export type FirestoreFields = Record<string, FirestoreValue>;

const encodeValue = (value: StoredValue): FirestoreValue => {
  if (value === null) {
    return { nullValue: null };
  }

  if (value instanceof Date) {
    return { timestampValue: value.toISOString() };
  }

  if (Array.isArray(value)) {
    return { arrayValue: { values: value.map(encodeValue) } };
  }

  switch (typeof value) {
    case 'string':
      return { stringValue: value };
    case 'number':
      return { integerValue: String(value) };
    case 'boolean':
      return { booleanValue: value };
    default:
      return { mapValue: { fields: encodeFields(value) } };
  }
};

export const encodeFields = (data: DocumentData): FirestoreFields =>
  Object.fromEntries(Object.entries(data).map(([field, value]) => [field, encodeValue(value)]));

const decodeValue = (value: FirestoreValue): StoredValue => {
  const [[type, content]] = Object.entries(value);

  switch (type) {
    case 'integerValue':
      return Number(content);
    case 'timestampValue':
      return new Date(content as string);
    case 'arrayValue':
      return ((content as { values?: FirestoreValue[] }).values ?? []).map(decodeValue);
    case 'mapValue':
      return decodeFields((content as { fields?: FirestoreFields }).fields);
    default:
      return content as string | number | boolean | null;
  }
};

export const decodeFields = (fields: FirestoreFields = {}): DocumentData =>
  Object.fromEntries(Object.entries(fields).map(([field, value]) => [field, decodeValue(value)]));
