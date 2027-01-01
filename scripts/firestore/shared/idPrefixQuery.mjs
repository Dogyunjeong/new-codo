import { FieldPath } from 'firebase-admin/firestore';

/** The documents of a collection whose id starts with `idPrefix`, in id order. */
export const queryByIdPrefix = (collection, idPrefix) =>
  collection
    .orderBy(FieldPath.documentId())
    .where(FieldPath.documentId(), '>=', collection.doc(idPrefix))
    // Sorts after every id that starts with the prefix.
    .where(FieldPath.documentId(), '<=', collection.doc(`${idPrefix}\uf8ff`));
