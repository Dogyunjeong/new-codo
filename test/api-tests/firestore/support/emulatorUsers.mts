import { afterAll } from 'vitest';
import { createEmulatorUser, type EmulatorUser } from './emulatorUser.mts';

/** Make users for one test file; their Firebase apps are closed when it ends. */
export const setUpEmulatorUsers = (): ((...names: string[]) => Promise<EmulatorUser[]>) => {
  const createdUsers: EmulatorUser[] = [];

  afterAll(async () => {
    await Promise.all(createdUsers.map((user) => user.dispose()));
  });

  return async (...names) => {
    const users = await Promise.all(names.map(createEmulatorUser));
    createdUsers.push(...users);
    return users;
  };
};
