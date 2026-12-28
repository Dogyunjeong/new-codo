/**
 * The rules let people store any value as the id of another document. One that cannot be
 * an id makes a lookup fail, and with it the whole screen, so check it first.
 */
export const isPossibleDocumentId = (id: unknown): id is string =>
  typeof id === 'string' && /^(?!__.*__$)[\w-]{1,128}$/.test(id);
