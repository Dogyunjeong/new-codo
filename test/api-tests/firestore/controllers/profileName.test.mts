import { expect, it } from 'vitest';
import { patchAsAdmin } from '../support/adminAccess.mts';
import { setUpEmulatorUsers } from '../support/emulatorUsers.mts';

const createUsers = setUpEmulatorUsers();

it('keeps someone without a name nameless when they save the rest of their profile', async () => {
  const [user] = await createUsers('nameless');
  const username = `nameless_${Date.now().toString(36)}`;
  await patchAsAdmin(`users/${user.uid}`, { displayName: null });
  await user.usernames.chooseUsername(username);

  const savedProfile = await user.profiles.updateOwnProfile({ bio: 'Runner', interests: [] });
  expect(savedProfile).toMatchObject({ displayName: username, bio: 'Runner' });
  expect((await user.profiles.getUserProfile(user.uid))?.displayName).toBeUndefined();

  await user.usernames.chooseUsername(`${username}_new`);
  const profile = await user.profiles.getUserProfile(user.uid);
  expect(profile?.displayName).toBeUndefined();
  expect(profile?.displayNameLower).toBe(`${username}_new`);
  expect((await user.profiles.getProfile(user.uid))?.displayName).toBe(`${username}_new`);
});

it('stores a new name, leaves it alone when it is left out, and refuses an empty one', async () => {
  const [user] = await createUsers('named');
  const profile = { bio: '', interests: [] };

  await user.profiles.updateOwnProfile({ ...profile, displayName: ' Mina Lee ' });
  await user.profiles.updateOwnProfile({ ...profile, bio: 'Runner' });
  expect(await user.profiles.getUserProfile(user.uid)).toMatchObject({
    displayName: 'Mina Lee',
    displayNameLower: 'mina lee',
    bio: 'Runner',
  });

  await expect(
    user.profiles.updateOwnProfile({ ...profile, displayName: '  ' }),
  ).rejects.toThrow('Display name is empty');
});
