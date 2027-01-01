import { Timestamp, type DocumentData } from 'firebase-admin/firestore';
import { getTestDb } from './emulator.mts';

const withDates = (data: DocumentData): DocumentData =>
  Object.fromEntries(
    Object.entries(data).map(([field, value]) => [
      field,
      value instanceof Timestamp ? value.toDate() : value,
    ]),
  );

/** A stored document, with its times as dates. Undefined when there is none. */
export const readStored = async (path: string): Promise<DocumentData | undefined> => {
  const data = (await getTestDb().doc(path).get()).data();
  return data && withDates(data);
};

const readAll = async (
  collectionId: string,
  userId: string,
): Promise<[path: string, data: DocumentData][]> => {
  const { docs } = await getTestDb().collection(collectionId).where('userId', '==', userId).get();

  return docs.map((document) => [document.ref.path, withDates(document.data())]);
};

/** Everything that sharing stores for a person, by path. */
export const readEverythingOf = async (userId: string): Promise<Record<string, DocumentData>> => {
  const user = await readStored(`users/${userId}`);
  const others = await Promise.all(
    ['usernames', 'journeys', 'posts'].map((collectionId) => readAll(collectionId, userId)),
  );

  return Object.fromEntries([...(user ? [[`users/${userId}`, user]] : []), ...others.flat()]);
};

/** The numbers that others can read about a person, in the order of the journeys' titles. */
export const readCountsOf = async (userId: string) => {
  const everything = Object.entries(await readEverythingOf(userId));
  const inCollection = (collectionId: string): DocumentData[] =>
    everything.filter(([path]) => path.startsWith(`${collectionId}/`)).map(([, data]) => data);
  const [user] = inCollection('users');

  return {
    user: user && { journeys: user.journeysCount, steps: user.stepsCount },
    usernames: inCollection('usernames').length,
    journeys: inCollection('journeys')
      .map(({ title, stepsCount }) => [title, stepsCount])
      .sort(),
    posts: inCollection('posts').length,
  };
};
