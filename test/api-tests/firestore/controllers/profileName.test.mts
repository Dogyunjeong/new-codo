import { expect, it } from 'vitest';
import { patchAsAdmin } from '../support/adminAccess.mts';
import { setUpEmulatorUsers } from '../support/emulatorUsers.mts';
import { readStoredUser } from '../support/storedUser.mts';

const createUsers = setUpEmulatorUsers();

it('keeps someone without a name nameless when they save the rest of their profile', async () => {
  const [user] = await createUsers('nameless');
  const username = `nameless_${Date.now().toString(36)}`;
  await patchAsAdmin(`users/${user.uid}`, { displayName: null });
  await user.usernames.chooseUsername(username);

  const savedProfile = await user.profiles.updateOwnProfile({ bio: 'Runner', interests: [] });
  expect(savedProfile).toMatchObject({ displayName: username, bio: 'Runner' });
  expect((await readStoredUser(user))?.displayName).toBeUndefined();

  await user.usernames.chooseUsername(`${username}_new`);
  const storedUser = await readStoredUser(user);
  expect(storedUser?.displayName).toBeUndefined();
  expect(storedUser?.displayNameLower).toBe(`${username}_new`);
  expect((await user.profiles.getProfile(user.uid))?.displayName).toBe(`${username}_new`);
});

it('stores a new name, leaves it alone when it is left out, and refuses an empty one', async () => {
  const [user] = await createUsers('named');
  const profile = { bio: '', interests: [] };

  await user.profiles.updateOwnProfile({ ...profile, displayName: ' Mina Lee ' });
  await user.profiles.updateOwnProfile({ ...profile, bio: 'Runner' });
  expect(await readStoredUser(user)).toMatchObject({
    displayName: 'Mina Lee',
    displayNameLower: 'mina lee',
    bio: 'Runner',
  });

  await expect(
    user.profiles.updateOwnProfile({ ...profile, displayName: '  ' }),
  ).rejects.toThrow('Display name is empty');
});
