import { Timestamp } from 'firebase-admin/firestore';
import { generateUsername, isUsernameValid, normalizeUsername } from '../shared/usernames.mjs';

const MAX_ATTEMPTS = 20;

const getJoinedTime = (userSnapshot) => {
  const createdAt = userSnapshot.get('createdAt');

  if (createdAt instanceof Timestamp) {
    return createdAt.toMillis();
  }

  return userSnapshot.createTime.toMillis();
};

/**
 * Who gets each username that several old accounts may share: the oldest one.
 * Reads all users, also in a run limited to some ids, because the oldest account
 * can be one that the run leaves alone.
 *
 * Returns a Map from the lowercase username to the user id.
 */
export const findOldestUsernameOwners = async (firestore) => {
  const { docs } = await firestore.collection('users').select('username', 'createdAt').get();
  const namesFromYoungestToOldest = docs
    .toSorted((first, second) => getJoinedTime(second) - getJoinedTime(first))
    .map((user) => [normalizeUsername(user.get('username')), user.id]);

  // For a name that comes back, a Map keeps the last entry: the oldest account.
  return new Map(namesFromYoungestToOldest);
};

const readReservation = async (firestore, username) => {
  const reference = firestore.collection('usernames').doc(username);
  const snapshot = await reference.get();
  return { reference, ownerId: snapshot.get('userId') };
};

const planReservation = (userSnapshot, reference) => ({
  reference,
  data: { userId: userSnapshot.id, createdAt: Timestamp.now() },
});

const planGeneratedUsername = async (firestore, userSnapshot, oldestOwners, attempt = 1) => {
  const username = generateUsername();
  const { reference, ownerId } = await readReservation(firestore, username);

  if (!ownerId && !oldestOwners.has(username)) {
    return {
      fields: { username, isUsernameChosen: false },
      reservation: planReservation(userSnapshot, reference),
    };
  }

  if (attempt === MAX_ATTEMPTS) {
    throw new Error(`No free username found for users/${userSnapshot.id}`);
  }

  return planGeneratedUsername(firestore, userSnapshot, oldestOwners, attempt + 1);
};

/**
 * Keeps the user's own name, in lowercase, or makes one up when theirs cannot be
 * used or belongs to somebody else. A reservation always decides who has a name.
 *
 * Returns { fields, reservation }: the username fields the user must have, and
 * the reservation to create, or null when they already hold it.
 */
export const planUsername = async (firestore, userSnapshot, oldestOwners) => {
  const username = normalizeUsername(userSnapshot.get('username'));

  if (!isUsernameValid(username)) {
    return planGeneratedUsername(firestore, userSnapshot, oldestOwners);
  }

  const { reference, ownerId } = await readReservation(firestore, username);

  if (ownerId === userSnapshot.id) {
    return { fields: { username }, reservation: null };
  }

  if (!ownerId && oldestOwners.get(username) === userSnapshot.id) {
    return { fields: { username }, reservation: planReservation(userSnapshot, reference) };
  }

  return planGeneratedUsername(firestore, userSnapshot, oldestOwners);
};
