import { randomUUID } from 'node:crypto';
import type { SignInCredentials } from '../../helpers/signIn';
import { createAuthAccount, writeDocuments } from './firebaseEmulatorRequests';

const PASSWORD = 'password123';

export interface TestPerson extends SignInCredentials {
  userId: string;
  displayName: string;
}

/** Writes the profile of someone who signed up earlier and has done nothing yet. */
export const writeNewProfile = async ({ userId, email, displayName }: TestPerson): Promise<void> => {
  const createdAt = new Date();

  await writeDocuments([
    {
      path: `users/${userId}`,
      data: {
        id: userId,
        username: email.split('@')[0],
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
      },
    },
  ]);
};

/**
 * Each test makes its own people, so tests can run at the same time and in any
 * order. Nothing is cleaned up: every email and id is new.
 */
export const createTestPerson = async (displayName: string): Promise<TestPerson> => {
  const email = `e2e_${randomUUID().replaceAll('-', '')}@example.com`;
  const userId = await createAuthAccount(email, PASSWORD);
  const person = { userId, email, password: PASSWORD, displayName };

  await writeNewProfile(person);
  return person;
};
