import { expect, type APIRequestContext } from '@playwright/test';
import { AUTH_EMULATOR_URL } from '../auth/helpers/emulatorAddresses';
import { DOCUMENTS_PATH, DOCUMENTS_URL } from './profileEmulators';

const PROJECT = 'demo-ziririt';
const AUTH_URL = `${AUTH_EMULATOR_URL}/identitytoolkit.googleapis.com/v1`;

/** The emulators let this token past the security rules. */
const ADMIN_HEADERS = { Authorization: 'Bearer owner' };

type DocumentValue = string | number | boolean | null | Date | string[];

type DocumentData = Record<string, DocumentValue>;

interface PersonCounts {
  followersCount?: number;
  followingCount?: number;
}

export interface TestPerson {
  userId: string;
  name: string;
  username: string;
  credentials: { email: string; password: string };
}

export interface TestStep {
  stepId: string;
  content: string;
}

const toFirestoreValue = (value: DocumentValue): Record<string, unknown> => {
  if (value === null) {
    return { nullValue: null };
  }

  if (value instanceof Date) {
    return { timestampValue: value.toISOString() };
  }

  if (Array.isArray(value)) {
    return { arrayValue: { values: value.map(toFirestoreValue) } };
  }

  switch (typeof value) {
    case 'number':
      return { integerValue: String(value) };
    case 'boolean':
      return { booleanValue: value };
    default:
      return { stringValue: value };
  }
};

export const writeDocument = async (
  request: APIRequestContext,
  documentPath: string,
  data: DocumentData,
): Promise<void> => {
  const fields = Object.fromEntries(
    Object.entries(data).map(([field, value]) => [field, toFirestoreValue(value)]),
  );
  const response = await request.patch(`${DOCUMENTS_URL}/${documentPath}`, {
    headers: ADMIN_HEADERS,
    data: { fields },
  });

  expect(response.ok()).toBe(true);
};

export const doesDocumentExist = async (
  request: APIRequestContext,
  documentPath: string,
): Promise<boolean> => {
  const response = await request.get(`${DOCUMENTS_URL}/${documentPath}`, {
    headers: ADMIN_HEADERS,
  });

  return response.ok();
};

export const getBlockPath = (blocker: TestPerson, blocked: TestPerson): string =>
  `blocks/${blocker.userId}_${blocked.userId}`;

export const getFollowPath = (follower: TestPerson, followed: TestPerson): string =>
  `follows/${follower.userId}_${followed.userId}`;

let createdPeopleCount = 0;

/** Someone who signed up earlier and has a name. Only for the test that creates them. */
export const createTestPerson = async (
  request: APIRequestContext,
  name: string,
  counts: PersonCounts = {},
): Promise<TestPerson> => {
  createdPeopleCount += 1;
  const username = `block_${Date.now()}_${process.pid}_${createdPeopleCount}`;
  const credentials = { email: `${username}@example.com`, password: 'password123' };
  const response = await request.post(`${AUTH_URL}/accounts:signUp?key=emulator`, {
    data: { ...credentials, returnSecureToken: true },
  });

  expect(response.ok()).toBe(true);
  const userId: string = (await response.json()).localId;
  const now = new Date();

  await writeDocument(request, `users/${userId}`, {
    id: userId,
    username,
    displayName: name,
    displayNameLower: name.toLowerCase(),
    interests: [],
    isPrivate: false,
    followersCount: counts.followersCount ?? 0,
    followingCount: counts.followingCount ?? 0,
    journeysCount: 0,
    stepsCount: 0,
    createdAt: now,
    updatedAt: now,
  });

  return { userId, name, username, credentials };
};

/** A public step without a journey. */
export const createTestStep = async (
  request: APIRequestContext,
  author: TestPerson,
): Promise<TestStep> => {
  const stepId = `step-of-${author.userId}`;
  const content = `A step by ${author.name}.`;
  const now = new Date();

  await writeDocument(request, `posts/${stepId}`, {
    id: stepId,
    userId: author.userId,
    isPrivate: false,
    content,
    mediaFiles: [],
    hashtags: [],
    isMilestone: false,
    moment: null,
    likesCount: 0,
    commentsCount: 0,
    happenedAt: now,
    createdAt: now,
    updatedAt: now,
  });

  return { stepId, content };
};

/** The people's counts are set when they are created. */
export const createTestFollow = (
  request: APIRequestContext,
  follower: TestPerson,
  followed: TestPerson,
): Promise<void> =>
  writeDocument(request, getFollowPath(follower, followed), {
    followerId: follower.userId,
    followingId: followed.userId,
    createdAt: new Date(),
  });

export const createTestBlock = (
  request: APIRequestContext,
  blocker: TestPerson,
  blocked: TestPerson,
  createdAt = new Date(),
): Promise<void> =>
  writeDocument(request, getBlockPath(blocker, blocked), {
    blockerId: blocker.userId,
    blockedId: blocked.userId,
    createdAt,
  });

export const saveStepFor = (
  request: APIRequestContext,
  person: TestPerson,
  { stepId }: TestStep,
): Promise<void> =>
  writeDocument(request, `users/${person.userId}/savedSteps/${stepId}`, {
    stepId,
    createdAt: new Date(),
  });

/** Deleting what is not there also succeeds, so this needs no list of what a test made. */
export const deleteTestPeople = async (
  request: APIRequestContext,
  people: TestPerson[],
): Promise<void> => {
  const documentPaths = people.flatMap((person) => [
    `users/${person.userId}`,
    `users/${person.userId}/private/account`,
    `usernames/${person.username}`,
    `posts/step-of-${person.userId}`,
    ...people.flatMap((otherPerson) => [
      getFollowPath(person, otherPerson),
      getBlockPath(person, otherPerson),
      `users/${person.userId}/savedSteps/step-of-${otherPerson.userId}`,
    ]),
  ]);

  const deletions = await Promise.all([
    request.post(`${DOCUMENTS_URL}:commit`, {
      headers: ADMIN_HEADERS,
      data: {
        writes: documentPaths.map((documentPath) => ({
          delete: `${DOCUMENTS_PATH}/${documentPath}`,
        })),
      },
    }),
    ...people.map(({ userId }) =>
      request.post(`${AUTH_URL}/projects/${PROJECT}/accounts:delete`, {
        headers: ADMIN_HEADERS,
        data: { localId: userId },
      }),
    ),
  ]);

  deletions.forEach((deletion) => expect(deletion.ok()).toBe(true));
};
