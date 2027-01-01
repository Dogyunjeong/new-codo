import { randomUUID } from 'node:crypto';
import { createAccount, deleteAccount } from './accounts';
import type { SignInCredentials } from './signIn';
import {
  deleteDocuments,
  findDocuments,
  findDocumentsOfUser,
  listDocumentPaths,
  writeDocuments,
} from './storedDocuments';
import { deletePhotosOfUser } from './storedPhotos';

export interface PersonDetails extends SignInCredentials {
  displayName: string;
  username: string;
}

export interface TestPerson extends PersonDetails {
  userId: string;
}

interface FollowCounts {
  followersCount?: number;
  followingCount?: number;
}

/** Someone who has not signed up yet. No other test uses them, so tests can run side by side. */
export const createPersonDetails = (displayName?: string): PersonDetails => {
  const uniquePart = randomUUID().replaceAll('-', '').slice(0, 12);

  return {
    displayName: displayName ?? `Robin ${uniquePart}`,
    username: `e2e_${uniquePart}`,
    // Differs from the username, so a test can tell where a username came from.
    email: `mail-${uniquePart}@example.com`,
    password: `Pass-${uniquePart}`,
  };
};

/** Writes the documents that a finished sign-up leaves behind. */
export const writeProfile = (
  { userId, username, displayName, email }: TestPerson,
  { followersCount = 0, followingCount = 0 }: FollowCounts = {},
): Promise<void> => {
  const now = new Date();

  return writeDocuments([
    {
      path: `users/${userId}`,
      data: {
        id: userId,
        username,
        isUsernameChosen: true,
        displayName,
        displayNameLower: displayName.toLowerCase(),
        interests: [],
        isPrivate: false,
        followersCount,
        followingCount,
        journeysCount: 0,
        stepsCount: 0,
        createdAt: now,
        updatedAt: now,
      },
    },
    { path: `usernames/${username}`, data: { userId, createdAt: now } },
    { path: `users/${userId}/private/account`, data: { email, updatedAt: now } },
  ]);
};

/** Gives this person a login and a profile. */
export const registerPerson = async (
  details: PersonDetails,
  followCounts?: FollowCounts,
): Promise<TestPerson> => {
  const userId = await createAccount({
    displayName: details.displayName,
    email: details.email,
    password: details.password,
  });
  const person = { ...details, userId };
  await writeProfile(person, followCounts);

  return person;
};

/** A new person who can log in and has done nothing yet. */
export const createTestPerson = (
  displayName?: string,
  followCounts?: FollowCounts,
): Promise<TestPerson> => registerPerson(createPersonDetails(displayName), followCounts);

type PersonToDelete = Pick<TestPerson, 'userId' | 'username'>;

const findPathsOfPerson = async ({ userId, username }: PersonToDelete): Promise<string[]> => {
  const [steps, ...otherDocuments] = await Promise.all([
    findDocumentsOfUser('posts', userId),
    findDocumentsOfUser('journeys', userId),
    findDocuments('follows', 'followerId', userId),
    findDocuments('follows', 'followingId', userId),
    findDocuments('blocks', 'blockerId', userId),
    findDocuments('blocks', 'blockedId', userId),
    findDocuments('reports', 'reporterId', userId),
  ]);
  const pathsInside = await Promise.all(
    [
      `users/${userId}/savedSteps`,
      `users/${userId}/private`,
      ...steps.flatMap(({ path }) => [`${path}/likes`, `${path}/comments`]),
    ].map(listDocumentPaths),
  );

  return [
    ...pathsInside.flat(),
    ...[steps, ...otherDocuments].flat().map(({ path }) => path),
    `usernames/${username}`,
    `users/${userId}`,
  ];
};

/** Leaves nothing of these people behind, also not what the app itself stored for them. */
export const deleteTestPeople = async (people: PersonToDelete[]): Promise<void> => {
  const paths = await Promise.all(people.map(findPathsOfPerson));

  // Two people can share a path, such as a follow, and Firestore takes a document once per write.
  await deleteDocuments([...new Set(paths.flat())]);
  await Promise.all(
    people.flatMap(({ userId }) => [deletePhotosOfUser(userId), deleteAccount(userId)]),
  );
};
