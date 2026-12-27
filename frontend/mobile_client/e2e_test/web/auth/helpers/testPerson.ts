import { randomUUID } from 'node:crypto';

export interface TestPerson {
  displayName: string;
  username: string;
  email: string;
  password: string;
}

/** A person no other test uses, so tests can run at the same time and again. */
export const createTestPerson = (): TestPerson => {
  const uniquePart = randomUUID().replaceAll('-', '').slice(0, 12);

  return {
    displayName: `Robin ${uniquePart}`,
    username: `robin_${uniquePart}`,
    // Differs from the username, so a test can tell where a username came from.
    email: `mail-${uniquePart}@example.com`,
    password: `Pass-${uniquePart}`,
  };
};
