import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  setDoc,
  updateDoc,
  writeBatch,
  type DocumentData,
} from 'firebase/firestore';
import { describe, it } from 'vitest';
import type { SignedInFirebase } from '../support/signedInFirebase.mts';
import {
  expectAllowed,
  expectRefused,
  newProfile,
  signInMember,
  signInWithoutProfile,
  writeProfile,
} from './rulesFixtures.mts';

/** The username that signInMember gives a member. */
const firstUsernameOf = (member: SignedInFirebase): string => member.uid.toLowerCase();

const newUsername = (): string =>
  `rules_${Date.now().toString(36)}${Math.random().toString(36).slice(2, 8)}`;

const usernameDoc = (member: SignedInFirebase, username: string) =>
  doc(member.db, 'usernames', username);

const profileDoc = (member: SignedInFirebase) => doc(member.db, 'users', member.uid);

const newReservation = (userId: string, overrides: DocumentData = {}): DocumentData => ({
  userId,
  createdAt: new Date(),
  ...overrides,
});

interface RenameParts {
  reservation?: DocumentData;
  isOldNameFreed?: boolean;
}

const rename = (
  member: SignedInFirebase,
  username: string,
  { reservation = newReservation(member.uid), isOldNameFreed = true }: RenameParts = {},
): Promise<void> => {
  const batch = writeBatch(member.db);
  batch.set(usernameDoc(member, username), reservation);
  batch.update(profileDoc(member), { username });

  if (isOldNameFreed) {
    batch.delete(usernameDoc(member, firstUsernameOf(member)));
  }

  return batch.commit();
};

describe.concurrent('usernames', () => {
  it('lets anyone look up one name, but nobody list them', async () => {
    const [owner, visitor] = await Promise.all([
      signInMember('owner'),
      signInWithoutProfile('visitor'),
    ]);

    await expectAllowed(getDoc(usernameDoc(visitor, firstUsernameOf(owner))));
    await expectAllowed(getDoc(usernameDoc(visitor, newUsername())));
    await expectRefused(getDocs(collection(visitor.db, 'usernames')));
  });

  it('refuses a new profile without a reservation, or with a name somebody else has', async () => {
    const [owner, newcomer] = await Promise.all([
      signInMember('owner'),
      signInWithoutProfile('newcomer'),
    ]);

    await expectRefused(setDoc(profileDoc(newcomer), newProfile(newcomer.uid)));
    await expectRefused(
      setDoc(
        profileDoc(newcomer),
        newProfile(newcomer.uid, { username: firstUsernameOf(owner) }),
      ),
    );
    await expectRefused(writeProfile(newcomer, { username: firstUsernameOf(owner) }));
    await expectAllowed(writeProfile(newcomer));
  });

  it('lets a user swap their name for a free one, and refuses a taken one', async () => {
    const [member, other] = await Promise.all([signInMember('member'), signInMember('other')]);

    await expectRefused(rename(member, firstUsernameOf(other)));
    await expectRefused(updateDoc(profileDoc(member), { username: firstUsernameOf(other) }));
    await expectRefused(updateDoc(profileDoc(member), { username: newUsername() }));
    await expectAllowed(rename(member, newUsername()));
    await expectAllowed(rename(other, firstUsernameOf(member)));
  });

  it('refuses holding two names', async () => {
    const member = await signInMember('hoarder');
    const secondName = newUsername();

    await expectRefused(setDoc(usernameDoc(member, secondName), newReservation(member.uid)));
    await expectRefused(rename(member, secondName, { isOldNameFreed: false }));
  });

  it('refuses a reservation for somebody else, or changing one', async () => {
    const [member, other] = await Promise.all([signInMember('member'), signInMember('other')]);
    const username = newUsername();

    await expectRefused(setDoc(usernameDoc(member, username), newReservation(other.uid)));
    await expectRefused(rename(member, username, { reservation: newReservation(other.uid) }));
    await expectRefused(
      updateDoc(usernameDoc(member, firstUsernameOf(member)), { userId: other.uid }),
    );
    await expectRefused(
      setDoc(usernameDoc(member, firstUsernameOf(other)), newReservation(member.uid)),
    );
  });

  it('refuses deleting the name of somebody else, or one still in use', async () => {
    const [member, other] = await Promise.all([signInMember('member'), signInMember('other')]);

    await expectRefused(deleteDoc(usernameDoc(member, firstUsernameOf(other))));
    await expectRefused(deleteDoc(usernameDoc(member, firstUsernameOf(member))));
  });

  it('lets a user leave only together with their name', async () => {
    const member = await signInMember('leaver');
    const batch = writeBatch(member.db);
    batch.delete(profileDoc(member));
    batch.delete(usernameDoc(member, firstUsernameOf(member)));

    await expectRefused(deleteDoc(profileDoc(member)));
    await expectAllowed(batch.commit());
  });

  it.each(['ab', 'a'.repeat(31), 'Upper_Case', 'with space', 'dot.name', 'naïve', 'admin', 'ziririt'])(
    'refuses the name "%s"',
    async (username) => {
      const member = await signInMember('member');

      await expectRefused(rename(member, username));
    },
  );

  it('refuses a reservation with other fields or without a real date', async () => {
    const member = await signInMember('member');
    const username = newUsername();

    await expectRefused(
      rename(member, username, { reservation: newReservation(member.uid, { note: 'extra' }) }),
    );
    await expectRefused(
      rename(member, username, { reservation: newReservation(member.uid, { createdAt: 'today' }) }),
    );
    await expectRefused(rename(member, username, { reservation: { userId: member.uid } }));
    await expectAllowed(rename(member, username));
  });
});
