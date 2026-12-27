import type { APIRequestContext } from '@playwright/test';
import { createAccount } from './emulatorAccounts';
import { createProfile } from './emulatorProfiles';
import { createTestPerson, type TestPerson } from './testPerson';

/** Gives this person an account and a profile, so they can log in. */
export const registerPerson = async (
  request: APIRequestContext,
  person: TestPerson,
): Promise<void> => {
  const uid = await createAccount(request, person);

  await createProfile(request, uid, person);
};

/** A new person who can log in. */
export const registerTestPerson = async (request: APIRequestContext): Promise<TestPerson> => {
  const person = createTestPerson();

  await registerPerson(request, person);
  return person;
};
