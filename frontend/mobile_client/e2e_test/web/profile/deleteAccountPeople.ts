import type { APIRequestContext } from '@playwright/test';
import { createAccount, findAccountsByEmail } from '../auth/helpers/emulatorAccounts';
import { createProfile } from '../auth/helpers/emulatorProfiles';
import { createTestPerson as createPersonDetails } from '../auth/helpers/testPerson';
import {
  createTestFollow,
  createTestPerson,
  createTestStep,
  deleteTestPeople,
  doesDocumentExist,
  getFollowPath,
  saveStepFor,
  type TestPerson,
  writeDocument,
} from './blockingPeople';
import { readDocument } from './profileViewData';

export interface LeavingPerson {
  person: TestPerson;
  /** Someone the person follows, and whose step they saved. */
  friend: TestPerson;
  /** Everything that has to be gone after the deletion. */
  documentPaths: string[];
}

/** A new person with an account, a profile, a step, a follow and a saved step. */
export const createLeavingPerson = async (request: APIRequestContext): Promise<LeavingPerson> => {
  const details = createPersonDetails();
  const userId = await createAccount(request, details);
  await createProfile(request, userId, details);
  const person: TestPerson = {
    userId,
    name: details.displayName,
    username: details.username,
    credentials: { email: details.email, password: details.password },
  };
  const friend = await createTestPerson(request, 'Mike Torres', { followersCount: 1 });
  const ownStep = await createTestStep(request, person);
  const friendsStep = await createTestStep(request, friend);
  await createTestFollow(request, person, friend);
  await saveStepFor(request, person, friendsStep);

  return {
    person,
    friend,
    documentPaths: [
      `users/${userId}`,
      `users/${userId}/private/account`,
      `users/${userId}/savedSteps/${friendsStep.stepId}`,
      `usernames/${person.username}`,
      `posts/${ownStep.stepId}`,
      getFollowPath(person, friend),
    ],
  };
};

/** As if another device had begun the deletion and stopped there. */
export const markDeletionAsStarted = (
  request: APIRequestContext,
  { userId }: TestPerson,
): Promise<void> =>
  writeDocument(request, `users/${userId}/private/account`, { deletionStartedAt: new Date() });

export const findExistingDocuments = async (
  request: APIRequestContext,
  documentPaths: string[],
): Promise<string[]> => {
  const existences = await Promise.all(
    documentPaths.map((documentPath) => doesDocumentExist(request, documentPath)),
  );

  return documentPaths.filter((_, index) => existences[index]);
};

/** Also removes an account that signed up again with the same email. */
export const removeAccountsWithEmail = async (
  request: APIRequestContext,
  email: string,
): Promise<void> => {
  const accounts = await findAccountsByEmail(request, email);
  const people = await Promise.all(
    accounts.map(async ({ localId }): Promise<TestPerson> => {
      const profile = await readDocument(request, `users/${localId}`);

      return {
        userId: localId,
        name: '',
        username: String(profile?.username?.stringValue ?? 'nobody'),
        credentials: { email, password: '' },
      };
    }),
  );

  if (people.length === 0) {
    return;
  }

  await deleteTestPeople(request, people);
};

export const removeLeavingPerson = async (
  request: APIRequestContext,
  { person, friend }: LeavingPerson,
): Promise<void> => {
  await removeAccountsWithEmail(request, person.credentials.email);
  await deleteTestPeople(request, [friend]);
};
