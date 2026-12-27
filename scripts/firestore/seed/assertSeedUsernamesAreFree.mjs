import { isSeedId } from './seedIds.mjs';

/** Stops the seed before it takes a username away from an account that is not its own. */
export const assertSeedUsernamesAreFree = async (firestore, usernameDocuments) => {
  const reservations = await firestore.getAll(
    ...usernameDocuments.map(({ path }) => firestore.doc(path)),
  );
  const usernamesOfOthers = reservations
    .filter((reservation) => reservation.exists && !isSeedId(reservation.get('userId')))
    .map(({ id }) => id);

  if (usernamesOfOthers.length === 0) {
    return;
  }

  throw new Error(
    `Another account in the emulator already uses: ${usernamesOfOthers.join(', ')}. Change or delete that account and run the seed again.`,
  );
};
