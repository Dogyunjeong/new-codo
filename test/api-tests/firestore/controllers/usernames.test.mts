import { doc, getDoc } from 'firebase/firestore';
import { afterAll, describe, expect, it } from 'vitest';
import {
  FirestoreAuthController,
  FirestoreUsernameController,
  UsernameError,
} from '@base/shared-api-controllers/firestore';
import {
  findFreeUsername,
  generateUsername,
  type RandomSource,
} from '../../../../packages/shared-api-controllers/src/firestore/usernameGenerator.mts';
import {
  getReservationOwnerId,
  runReservationTransaction,
} from '../../../../packages/shared-api-controllers/src/firestore/usernameReservations.mts';
import { isUsernameValid } from '../../../../packages/shared-api-controllers/src/firestore/usernameText.mts';
import usernameWords from '../../../../packages/shared-api-controllers/src/firestore/usernameWords.json';
import { patchAsAdmin } from '../rules/rulesFixtures.mts';
import type { EmulatorUser } from '../support/emulatorUser.mts';
import { setUpEmulatorUsers } from '../support/emulatorUsers.mts';
import { signInNewUser, type SignedInFirebase } from '../support/signedInFirebase.mts';

const createUsers = setUpEmulatorUsers();
const usersWithoutProfile: SignedInFirebase[] = [];

afterAll(async () => {
  await Promise.all(usersWithoutProfile.map((user) => user.dispose()));
});

const signInWithoutProfile = async (name: string): Promise<SignedInFirebase> => {
  const user = await signInNewUser(name);
  usersWithoutProfile.push(user);
  return user;
};

const newUsername = (prefix: string): string =>
  `${prefix}_${Date.now().toString(36)}${Math.random().toString(36).slice(2, 8)}`;

const readOwnerId = async (firebase: SignedInFirebase, username: string): Promise<string | null> => {
  const reservation = await getDoc(doc(firebase.db, 'usernames', username));
  return reservation.data()?.userId ?? null;
};

const readUsername = async (user: EmulatorUser): Promise<string> =>
  (await user.auth.getCurrentUser())?.username ?? '';

/** A user from before unique usernames: the name in the profile was never reserved. */
const createOldUser = async (username: string | null): Promise<EmulatorUser> => {
  const [user] = await createUsers('old');
  await patchAsAdmin(`users/${user.uid}`, { username });
  return user;
};

/** Gives the values one by one, and then real random numbers. */
const startWith = (...values: number[]): RandomSource => {
  const remainingValues = [...values];
  return () => remainingValues.shift() ?? Math.random();
};

describe('made-up usernames', () => {
  const { moods, looks, things } = usernameWords;
  const wordLists = [moods, looks, things];

  it('has far more than 100,000 names, without repeated words', () => {
    const allWords = wordLists.flat();

    expect(moods.length * looks.length * things.length).toBeGreaterThan(500_000);
    expect(new Set(allWords).size).toBe(allWords.length);
    expect(allWords.filter((word) => !/^[a-z]+$/.test(word))).toEqual([]);
  });

  it('keeps even the longest name within the limits', () => {
    const longestName = wordLists
      .map((words) => words.reduce((longest, word) => (word.length > longest.length ? word : longest)))
      .join('_');

    expect(longestName.length).toBeLessThanOrEqual(30);
    expect(isUsernameValid(longestName)).toBe(true);
  });

  it('takes one word of each list, chosen by the random source', () => {
    expect(generateUsername(() => 0)).toBe(`${moods[0]}_${looks[0]}_${things[0]}`);
    expect(generateUsername(() => 0.999999)).toBe(
      `${moods.at(-1)}_${looks.at(-1)}_${things.at(-1)}`,
    );
  });

  it('skips taken names, and gives up when every name is taken', async () => {
    const takenName = generateUsername(() => 0);
    const isTaken = async (username: string) => username === takenName;

    expect(await findFreeUsername(isTaken, startWith(0, 0, 0, 0.5, 0.5, 0.5))).toBe(
      generateUsername(() => 0.5),
    );
    await expect(findFreeUsername(async () => true)).rejects.toThrow('No free username');
  });
});

describe.concurrent('the username of a new user', () => {
  it('is made up, reserved and not marked as chosen, with nothing from the email', async () => {
    const user = await signInWithoutProfile('secretemail');
    const auth = new FirestoreAuthController(user);
    const stored = await auth.ensureUser({ uid: user.uid, email: user.email });

    expect(stored.username).toMatch(/^[a-z]+_[a-z]+_[a-z]+$/);
    expect(JSON.stringify(stored)).not.toContain('secretemail');
    expect(stored).toMatchObject({ isUsernameChosen: false, displayNameLower: stored.username });
    expect(await auth.getCurrentUser()).toMatchObject({
      username: stored.username,
      isUsernameChosen: false,
    });
    expect(await readOwnerId(user, stored.username)).toBe(user.uid);
  });

  it('is the same one when the app asks several times at once', async () => {
    const user = await signInWithoutProfile('twice');
    const auth = new FirestoreAuthController(user);
    const ensure = () => auth.ensureUser({ uid: user.uid, email: user.email });
    const storedUsers = await Promise.all([ensure(), ensure(), ensure()]);
    const [{ username }] = storedUsers;

    expect(storedUsers.map((stored) => stored.username)).toEqual([username, username, username]);
    expect((await auth.getCurrentUser())?.username).toBe(username);
    expect(await readOwnerId(user, username)).toBe(user.uid);
  });

  it('differs when two new users are given the same name first', async () => {
    const [first, second] = await Promise.all([
      signInWithoutProfile('first'),
      signInWithoutProfile('second'),
    ]);
    const sameNumbers = [Math.random(), Math.random(), Math.random()];
    const signUp = (user: SignedInFirebase) =>
      new FirestoreAuthController(user, startWith(...sameNumbers)).ensureUser({
        uid: user.uid,
        email: user.email,
      });
    const [firstStored, secondStored] = await Promise.all([signUp(first), signUp(second)]);

    expect(firstStored.username).not.toBe(secondStored.username);
    expect(await readOwnerId(first, firstStored.username)).toBe(first.uid);
    expect(await readOwnerId(first, secondStored.username)).toBe(second.uid);
  });
});

describe.concurrent('checking and suggesting usernames', () => {
  it('tells available, own, taken and invalid names apart', async () => {
    const [owner, other] = await createUsers('owner', 'other');
    const username = await readUsername(owner);
    const freeName = newUsername('free');

    expect(await owner.usernames.checkUsername(` @${username.toUpperCase()} `)).toEqual({
      username,
      status: 'own',
    });
    expect(await other.usernames.checkUsername(username)).toEqual({ username, status: 'taken' });
    expect(await other.usernames.checkUsername(freeName)).toEqual({
      username: freeName,
      status: 'available',
    });
  });

  it('refuses names of the wrong form as invalid, and official ones as reserved', async () => {
    const [user] = await createUsers('typist');
    const invalidNames = ['', 'ab', 'a'.repeat(31), 'two words', 'john.doe', '지은이', 'a/b', '__maya__'];
    const refusedNames = [
      ...invalidNames.map((text) => ({ text, problem: 'invalid' })),
      ...['Admin', '@ziririt'].map((text) => ({ text, problem: 'reserved' })),
    ];

    await Promise.all(
      refusedNames.map(async ({ text, problem }) => {
        expect((await user.usernames.checkUsername(text)).status, text).toBe(problem);
        await expect(user.usernames.chooseUsername(text)).rejects.toMatchObject({ code: problem });
      }),
    );
  });

  it('checks and suggests names for someone who is signed out', async () => {
    const [owner] = await createUsers('owner');
    const signedOut = new FirestoreUsernameController({ ...owner, getCurrentUid: () => null });
    const username = await readUsername(owner);
    const freeName = newUsername('free');

    expect((await signedOut.checkUsername(username)).status).toBe('taken');
    expect((await signedOut.checkUsername(freeName)).status).toBe('available');
    expect((await signedOut.checkUsername(await signedOut.suggestUsername())).status).toBe('available');
    await expect(signedOut.chooseUsername(freeName)).rejects.toThrow('Not authenticated');
  });
});

describe.concurrent('choosing a username', () => {
  it('reserves the new name and frees the old one', async () => {
    const [user, other] = await createUsers('chooser', 'other');
    const oldName = await readUsername(user);
    const newName = newUsername('new');

    expect(await user.usernames.chooseUsername(` @${newName.toUpperCase()}`)).toBe(newName);
    expect(await user.auth.getCurrentUser()).toMatchObject({
      username: newName,
      isUsernameChosen: true,
      displayNameLower: 'chooser',
    });
    expect(await readOwnerId(user, newName)).toBe(user.uid);
    expect(await readOwnerId(user, oldName)).toBeNull();
    expect(await other.usernames.chooseUsername(oldName)).toBe(oldName);
  });

  it('marks the made-up name as chosen when the user keeps it', async () => {
    const [user] = await createUsers('keeper');
    const username = await readUsername(user);

    expect(await user.usernames.chooseUsername(username)).toBe(username);
    expect(await user.auth.getCurrentUser()).toMatchObject({ username, isUsernameChosen: true });
    expect(await readOwnerId(user, username)).toBe(user.uid);
  });

  it('refuses the name of somebody else and changes nothing', async () => {
    const [owner, user] = await createUsers('owner', 'user');
    const [takenName, ownName] = await Promise.all([readUsername(owner), readUsername(user)]);
    const refusal = user.usernames.chooseUsername(takenName);

    await expect(refusal).rejects.toBeInstanceOf(UsernameError);
    await expect(refusal).rejects.toMatchObject({ code: 'taken' });
    expect(await user.auth.getCurrentUser()).toMatchObject({
      username: ownName,
      isUsernameChosen: false,
    });
    expect(await readOwnerId(user, ownName)).toBe(user.uid);
  });

  it('gives a name to only one of two people who choose it at the same time', async () => {
    const racers = await createUsers('racer', 'rival');
    const oldNames = await Promise.all(racers.map(readUsername));
    const wantedName = newUsername('wanted');
    const results = await Promise.allSettled(
      racers.map((racer) => racer.usernames.chooseUsername(wantedName)),
    );
    const winnerIndex = results.findIndex(({ status }) => status === 'fulfilled');
    const loserIndex = 1 - winnerIndex;

    expect(results[winnerIndex]).toMatchObject({ value: wantedName });
    expect(results[loserIndex]).toMatchObject({ status: 'rejected', reason: { code: 'taken' } });
    expect(await readOwnerId(racers[0], wantedName)).toBe(racers[winnerIndex].uid);
    expect(await readUsername(racers[loserIndex])).toBe(oldNames[loserIndex]);
    expect(await readOwnerId(racers[0], oldNames[loserIndex])).toBe(racers[loserIndex].uid);
  });

  it('sees a name as taken when somebody reserves it right after it was read', async () => {
    const [slowUser, fastUser] = await createUsers('slow', 'fast');
    const wantedName = newUsername('wanted');
    const reservationRef = doc(slowUser.db, 'usernames', wantedName);
    const ownersSeen: (string | null)[] = [];

    await runReservationTransaction(slowUser, async (transaction) => {
      const ownerId = getReservationOwnerId(await transaction.get(reservationRef));
      ownersSeen.push(ownerId);

      if (ownerId) {
        return;
      }

      await fastUser.usernames.chooseUsername(wantedName);
      transaction.set(reservationRef, { userId: slowUser.uid, createdAt: new Date() });
      transaction.update(doc(slowUser.db, 'users', slowUser.uid), { username: wantedName });
    });

    expect(ownersSeen).toEqual([null, fastUser.uid]);
  });

  it('keeps users without a display name findable by their username', async () => {
    const [user] = await createUsers('nameless');
    await patchAsAdmin(`users/${user.uid}`, { displayName: null });
    const username = newUsername('nameless');
    await user.usernames.chooseUsername(username);

    expect((await user.auth.getCurrentUser())?.displayNameLower).toBe(username);
  });
});

describe.concurrent('a user from before unique usernames', () => {
  it('can keep their name, which is then reserved', async () => {
    const username = newUsername('old');
    const user = await createOldUser(username);

    expect((await user.usernames.checkUsername(username)).status).toBe('own');
    expect(await user.usernames.chooseUsername(username)).toBe(username);
    expect(await readOwnerId(user, username)).toBe(user.uid);
  });

  it.each(['Old.Name', '__old__', 'a/b', '', null])('can leave the unusable name %j', async (oldName) => {
    const user = await createOldUser(oldName);
    const username = newUsername('fresh');

    expect(await user.usernames.chooseUsername(username)).toBe(username);
    expect(await readOwnerId(user, username)).toBe(user.uid);
  });

  it('does not take the reservation of somebody who shares their name', async () => {
    const [holder] = await createUsers('holder');
    const sharedName = await readUsername(holder);
    const user = await createOldUser(sharedName);

    await expect(user.usernames.chooseUsername(sharedName)).rejects.toMatchObject({ code: 'taken' });
    await user.usernames.chooseUsername(newUsername('fresh'));
    expect(await readOwnerId(user, sharedName)).toBe(holder.uid);
  });
});

describe.concurrent('deleting an account', () => {
  it('frees the username for somebody else', async () => {
    const [leaver, other] = await createUsers('leaver', 'other');
    const username = await readUsername(leaver);
    await leaver.profiles.deleteProfile(leaver.uid);

    expect((await other.usernames.checkUsername(username)).status).toBe('available');
    expect(await other.usernames.chooseUsername(username)).toBe(username);
    expect(await readOwnerId(other, username)).toBe(other.uid);
  });

  it.each(['', 'a/b', '__old__', null])('works with the unusable old name %j', async (oldName) => {
    const user = await createOldUser(oldName);
    await user.profiles.deleteProfile(user.uid);

    expect(await user.profiles.getProfile(user.uid)).toBeNull();
  });

  it('leaves the reservation of somebody who shares the name', async () => {
    const [holder] = await createUsers('holder');
    const sharedName = await readUsername(holder);
    const user = await createOldUser(sharedName);
    await user.profiles.deleteProfile(user.uid);

    expect(await readOwnerId(holder, sharedName)).toBe(holder.uid);
  });
});
