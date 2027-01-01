import { findAccountsByEmail } from '../../support/accounts';
import { doesDocumentExist, readDocument, writeDocuments } from '../../support/storedDocuments';
import { getFollowPath, toFollowDocument, toSavedStepDocument } from '../../support/testDocuments';
import { createTestPerson, deleteTestPeople, type TestPerson } from '../../support/testPeople';
import { createTestStep } from './testSteps';

export interface LeavingPerson {
  person: TestPerson;
  /** Someone the person follows, and whose step they saved. */
  friend: TestPerson;
  /** Everything that has to be gone after the deletion. */
  documentPaths: string[];
}

/** A new person with an account, a profile, a step, a follow and a saved step. */
export const createLeavingPerson = async (): Promise<LeavingPerson> => {
  const person = await createTestPerson();
  const friend = await createTestPerson('Mike Torres', { followersCount: 1 });
  const ownStep = await createTestStep(person);
  const friendsStep = await createTestStep(friend);
  await writeDocuments([
    toFollowDocument(person.userId, friend.userId),
    toSavedStepDocument(person.userId, friendsStep.stepId),
  ]);

  return {
    person,
    friend,
    documentPaths: [
      `users/${person.userId}`,
      `users/${person.userId}/private/account`,
      `users/${person.userId}/savedSteps/${friendsStep.stepId}`,
      `usernames/${person.username}`,
      `posts/${ownStep.stepId}`,
      getFollowPath(person.userId, friend.userId),
    ],
  };
};

/** As if another device had begun the deletion and stopped there. */
export const markDeletionAsStarted = ({ userId }: TestPerson): Promise<void> =>
  writeDocuments([
    { path: `users/${userId}/private/account`, data: { deletionStartedAt: new Date() } },
  ]);

export const findExistingDocuments = async (documentPaths: string[]): Promise<string[]> => {
  const existences = await Promise.all(documentPaths.map(doesDocumentExist));

  return documentPaths.filter((_, index) => existences[index]);
};

/** Also removes an account that signed up again with the same email. */
export const removeAccountsWithEmail = async (email: string): Promise<void> => {
  const accounts = await findAccountsByEmail(email);

  if (accounts.length === 0) {
    return;
  }

  const people = await Promise.all(
    accounts.map(async ({ localId }) => {
      const profile = await readDocument(`users/${localId}`);
      return { userId: localId, username: String(profile?.username ?? 'nobody') };
    }),
  );
  await deleteTestPeople(people);
};

export const removeLeavingPerson = async ({ person, friend }: LeavingPerson): Promise<void> => {
  await removeAccountsWithEmail(person.email);
  await deleteTestPeople([friend]);
};
