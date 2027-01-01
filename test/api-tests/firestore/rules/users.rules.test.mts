import {
  collection,
  deleteDoc,
  deleteField,
  doc,
  documentId,
  getDoc,
  getDocs,
  increment,
  limit,
  orderBy,
  query,
  setDoc,
  updateDoc,
  where,
  writeBatch,
} from 'firebase/firestore';
import { describe, it } from 'vitest';
import { patchAsAdmin } from '../support/adminAccess.mts';
import {
  expectAllowed,
  expectRefused,
  followMember,
  newProfile,
  signInMember,
  signInWithoutProfile,
  unfollowMember,
  writeProfile,
} from './rulesFixtures.mts';

describe.concurrent('users', () => {
  it('lets a new user create their profile and private account together', async () => {
    const member = await signInWithoutProfile('newcomer');
    const profile = newProfile(member.uid);
    const batch = writeBatch(member.db);
    batch.set(doc(member.db, 'users', member.uid), profile);
    batch.set(doc(member.db, 'usernames', profile.username), {
      userId: member.uid,
      createdAt: new Date(),
    });
    batch.set(doc(member.db, 'users', member.uid, 'private', 'account'), {
      email: member.email,
      updatedAt: new Date(),
    });

    await expectAllowed(batch.commit());
  });

  it('refuses a new profile with an email, a head start in counts, or for someone else', async () => {
    const member = await signInWithoutProfile('forger');
    const otherId = `${member.uid}-other`;
    const foreignProfile = writeBatch(member.db);
    foreignProfile.set(
      doc(member.db, 'users', otherId),
      newProfile(otherId, { username: member.uid.toLowerCase() }),
    );
    foreignProfile.set(doc(member.db, 'usernames', member.uid.toLowerCase()), {
      userId: member.uid,
      createdAt: new Date(),
    });

    await expectRefused(writeProfile(member, { email: member.email }));
    await Promise.all(
      ['followersCount', 'followingCount', 'journeysCount', 'stepsCount'].map((field) =>
        expectRefused(writeProfile(member, { [field]: 1 })),
      ),
    );
    await expectRefused(foreignProfile.commit());
    // The same profile without any of these is fine.
    await expectAllowed(writeProfile(member));
  });

  it('lets anyone read and search profiles, and only the owner edit one', async () => {
    const [owner, visitor] = await Promise.all([signInMember('owner'), signInMember('visitor')]);
    const users = collection(visitor.db, 'users');

    await expectAllowed(getDoc(doc(visitor.db, 'users', owner.uid)));
    await expectAllowed(getDocs(query(users, where(documentId(), 'in', [owner.uid, visitor.uid]))));
    await Promise.all(
      ['displayNameLower', 'username'].map((field) =>
        expectAllowed(
          getDocs(
            query(users, where(field, '>=', 'r'), where(field, '<=', 'r\uf8ff'), orderBy(field), limit(5)),
          ),
        ),
      ),
    );
    await expectAllowed(
      updateDoc(doc(owner.db, 'users', owner.uid), {
        displayName: 'New Name',
        displayNameLower: 'new name',
        bio: 'Hello',
        interests: ['health'],
        updatedAt: new Date(),
      }),
    );
    await expectRefused(updateDoc(doc(visitor.db, 'users', owner.uid), { displayName: 'Hacked' }));
    await expectRefused(deleteDoc(doc(visitor.db, 'users', owner.uid)));
  });

  it('never lets an email into the public profile, but tolerates an old one', async () => {
    const member = await signInMember('legacy');
    const profile = doc(member.db, 'users', member.uid);

    await expectRefused(updateDoc(profile, { email: member.email }));

    await patchAsAdmin(`users/${member.uid}`, { email: 'old@example.com' });
    await expectAllowed(updateDoc(profile, { bio: 'Still editable' }));
    await expectRefused(updateDoc(profile, { email: 'new@example.com' }));
    await expectAllowed(updateDoc(profile, { email: deleteField() }));
  });

  it('keeps the private account and saved steps to their owner', async () => {
    const [owner, visitor] = await Promise.all([signInMember('owner'), signInMember('visitor')]);
    const privatePaths = [
      ['private', 'account'],
      ['savedSteps', 'step-1'],
    ] as const;

    await Promise.all(
      privatePaths.map(async ([collectionName, id]) => {
        const ownDoc = doc(owner.db, 'users', owner.uid, collectionName, id);
        const foreignDoc = doc(visitor.db, 'users', owner.uid, collectionName, id);

        await expectAllowed(setDoc(ownDoc, { createdAt: new Date() }));
        await expectAllowed(getDoc(ownDoc));
        await expectRefused(getDoc(foreignDoc));
        await expectRefused(setDoc(foreignDoc, { createdAt: new Date() }));
        await expectRefused(deleteDoc(foreignDoc));
      }),
    );

    const ownSavedSteps = collection(owner.db, 'users', owner.uid, 'savedSteps');
    await expectAllowed(getDocs(query(ownSavedSteps, orderBy('createdAt', 'desc'))));
    await expectAllowed(getDocs(query(ownSavedSteps, where(documentId(), 'in', ['step-1', 'step-2']))));
    await expectRefused(getDocs(collection(visitor.db, 'users', owner.uid, 'savedSteps')));
    await expectAllowed(deleteDoc(doc(owner.db, 'users', owner.uid, 'savedSteps', 'step-1')));
  });

  it('lets a user delete their profile, username and private account together', async () => {
    const member = await signInMember('leaver');
    const batch = writeBatch(member.db);
    batch.delete(doc(member.db, 'users', member.uid));
    batch.delete(doc(member.db, 'usernames', member.uid.toLowerCase()));
    batch.delete(doc(member.db, 'users', member.uid, 'private', 'account'));

    await expectAllowed(batch.commit());
  });
});

describe.concurrent('own step and journey counts', () => {
  it.each(['stepsCount', 'journeysCount'])('lets %s rise by one, fall freely, and never pass 0', async (field) => {
    const member = await signInMember('counter');
    const profile = doc(member.db, 'users', member.uid);

    await expectRefused(updateDoc(profile, { [field]: increment(2) }));
    await expectAllowed(updateDoc(profile, { [field]: increment(1) }));
    await expectAllowed(updateDoc(profile, { [field]: increment(1) }));
    await expectAllowed(updateDoc(profile, { [field]: 0 }));
    await expectRefused(updateDoc(profile, { [field]: increment(-1) }));
    await expectRefused(updateDoc(profile, { [field]: 'many' }));
  });

  it('refuses changing the counts of someone else', async () => {
    const [owner, visitor] = await Promise.all([signInMember('owner'), signInMember('visitor')]);
    const foreignProfile = doc(visitor.db, 'users', owner.uid);

    await expectRefused(updateDoc(foreignProfile, { stepsCount: increment(1) }));
    await expectRefused(updateDoc(foreignProfile, { journeysCount: increment(1) }));
    await expectRefused(updateDoc(foreignProfile, { followingCount: increment(1) }));
  });
});

describe.concurrent('follows', () => {
  it('lets a user follow and unfollow with both counts, and anyone list follows', async () => {
    const [fan, star] = await Promise.all([signInMember('fan'), signInMember('star')]);
    const follows = collection(star.db, 'follows');

    await expectAllowed(getDoc(doc(fan.db, 'follows', `${fan.uid}_${star.uid}`)));
    await expectAllowed(followMember(fan, star.uid));
    await expectAllowed(getDocs(query(follows, where('followingId', '==', star.uid))));
    await expectAllowed(getDocs(query(follows, where('followerId', '==', fan.uid))));
    await expectAllowed(unfollowMember(fan, star.uid));
  });

  it('refuses follower counts without a real follow', async () => {
    const [fan, star] = await Promise.all([signInMember('fan'), signInMember('star')]);
    const starProfile = doc(fan.db, 'users', star.uid);

    await expectRefused(updateDoc(starProfile, { followersCount: increment(1) }));
    await expectRefused(updateDoc(doc(star.db, 'users', star.uid), { followersCount: increment(1) }));
    await followMember(fan, star.uid);
    await expectRefused(updateDoc(starProfile, { followersCount: increment(1) }));
    await expectRefused(updateDoc(starProfile, { followersCount: increment(-1) }));
  });

  it('refuses a follow or unfollow whose counts do not match', async () => {
    const [fan, star] = await Promise.all([signInMember('fan'), signInMember('star')]);

    await expectRefused(followMember(fan, star.uid, { followingCount: 1, followersCount: 2 }));
    await expectRefused(followMember(fan, star.uid, { followingCount: 1, followersCount: 0 }));
    await expectRefused(followMember(fan, star.uid, { followingCount: 0, followersCount: 1 }));
    await followMember(fan, star.uid);
    await expectRefused(unfollowMember(fan, star.uid, { followingCount: -1, followersCount: 0 }));
    await expectRefused(deleteDoc(doc(fan.db, 'follows', `${fan.uid}_${star.uid}`)));
  });

  it('refuses following yourself and following in the name of someone else', async () => {
    const [fan, star] = await Promise.all([signInMember('fan'), signInMember('star')]);
    const forgedFollow = writeBatch(fan.db);
    forgedFollow.set(doc(fan.db, 'follows', `${star.uid}_${fan.uid}`), {
      followerId: star.uid,
      followingId: fan.uid,
      createdAt: new Date(),
    });

    await expectRefused(followMember(fan, fan.uid));
    await expectRefused(forgedFollow.commit());
  });

  it('lets a user drop a follow of someone whose profile is gone', async () => {
    const [fan, star] = await Promise.all([signInMember('fan'), signInMember('star')]);
    await followMember(fan, star.uid);
    const starLeaves = writeBatch(star.db);
    starLeaves.delete(doc(star.db, 'users', star.uid));
    starLeaves.delete(doc(star.db, 'usernames', star.uid.toLowerCase()));
    await starLeaves.commit();

    const batch = writeBatch(fan.db);
    batch.delete(doc(fan.db, 'follows', `${fan.uid}_${star.uid}`));
    batch.update(doc(fan.db, 'users', fan.uid), { followingCount: increment(-1) });
    await expectAllowed(batch.commit());
  });
});
