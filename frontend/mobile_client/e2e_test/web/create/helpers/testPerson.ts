import { randomUUID } from 'node:crypto';
import type { SignInCredentials } from '../../helpers/signIn';
import { authEmulator, storageEmulator } from './emulatorRequests';
import { deleteDocument, readDocumentsOfUser, saveDocument } from './storedDocuments';

export interface TestJourney {
  id: string;
  title: string;
}

export interface TestStep {
  id: string;
  content: string;
}

export interface TestPerson {
  id: string;
  username: string;
  displayName: string;
  credentials: SignInCredentials;
}

const MINUTE_IN_MS = 60 * 1000;

const createId = (): string => `e2e-${randomUUID().slice(0, 13)}`;

const minutesAgo = (minutes: number): Date => new Date(Date.now() - minutes * MINUTE_IN_MS);

/** A person of their own for one test, because the emulators are shared. */
export const createTestPerson = async (): Promise<TestPerson> => {
  const id = createId();
  const username = id.replaceAll('-', '_');
  const displayName = 'Robin Vale';
  const credentials = { email: `${id}@example.com`, password: 'password123' };
  const createdAt = minutesAgo(600);

  await authEmulator.createAccount({ localId: id, displayName, ...credentials });
  await saveDocument(`users/${id}`, {
    id,
    username,
    displayName,
    displayNameLower: displayName.toLowerCase(),
    interests: [],
    isPrivate: false,
    followersCount: 0,
    followingCount: 0,
    journeysCount: 0,
    stepsCount: 0,
    createdAt,
    updatedAt: createdAt,
  });

  return { id, username, displayName, credentials };
};

interface JourneyOptions {
  title: string;
  category?: string;
  /** Public steps show up in every feed of the shared emulators, so private is the default. */
  isPrivate?: boolean;
  createdMinutesAgo?: number;
  /** Null for a journey without steps */
  lastStepMinutesAgo?: number | null;
  stepsCount?: number;
}

export const createTestJourney = async (
  person: TestPerson,
  {
    title,
    category = 'learning',
    isPrivate = true,
    createdMinutesAgo = 500,
    lastStepMinutesAgo = null,
    stepsCount = 0,
  }: JourneyOptions,
): Promise<TestJourney> => {
  const id = createId();
  const createdAt = minutesAgo(createdMinutesAgo);

  await saveDocument(`journeys/${id}`, {
    id,
    userId: person.id,
    title,
    titleLower: title.toLowerCase(),
    description: '',
    category,
    isPrivate,
    stepsCount,
    lastStepAt: lastStepMinutesAgo === null ? null : minutesAgo(lastStepMinutesAgo),
    createdAt,
    updatedAt: createdAt,
  });

  return { id, title };
};

/** Public by default, so that somebody else can be inspired by it. */
export const createTestStep = async (
  author: TestPerson,
  journey: TestJourney,
  {
    content,
    hashtags = [],
    isPrivate = false,
  }: { content: string; hashtags?: string[]; isPrivate?: boolean },
): Promise<TestStep> => {
  const id = createId();
  const createdAt = minutesAgo(30);

  await saveDocument(`posts/${id}`, {
    id,
    userId: author.id,
    journeyId: journey.id,
    journeyTitle: journey.title,
    journeyCategory: 'learning',
    isPrivate,
    content,
    mediaFiles: [],
    hashtags,
    isMilestone: false,
    moment: null,
    likesCount: 0,
    commentsCount: 0,
    happenedAt: createdAt,
    createdAt,
    updatedAt: createdAt,
  });

  return { id, content };
};

export const saveStepForLater = (person: TestPerson, step: TestStep): Promise<void> =>
  saveDocument(`users/${person.id}/savedSteps/${step.id}`, {
    stepId: step.id,
    createdAt: new Date(),
  });

/** Leaves nothing of the person behind in the shared emulators. */
export const deleteTestPerson = async (person: TestPerson): Promise<void> => {
  const [steps, journeys, photoNames] = await Promise.all([
    readDocumentsOfUser<{ id: string }>('posts', person.id),
    readDocumentsOfUser<{ id: string }>('journeys', person.id),
    storageEmulator.listFileNames(`media/${person.id}/`),
  ]);

  await Promise.all([
    ...steps.map(({ id }) => deleteDocument(`posts/${id}`)),
    ...journeys.map(({ id }) => deleteDocument(`journeys/${id}`)),
    ...photoNames.map((name) => storageEmulator.deleteFile(name)),
    deleteDocument(`users/${person.id}/private/account`),
    deleteDocument(`users/${person.id}`),
    authEmulator.deleteAccount(person.id),
  ]);
};
