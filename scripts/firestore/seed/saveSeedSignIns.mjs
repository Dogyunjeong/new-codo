import { people, SEED_PASSWORD } from './data/people.mjs';
import { describeSeedPhotoFile } from './photos/seedPhotoFiles.mjs';
import { toSeedId } from './seedIds.mjs';

const createSignIn = async (auth, signIn) => {
  try {
    await auth.createUser({ ...signIn, password: SEED_PASSWORD });
  } catch (error) {
    if (error.code === 'auth/email-already-exists') {
      throw new Error(
        `Another account in the emulator already uses ${signIn.email}. Delete that account and run the seed again.`,
      );
    }

    throw error;
  }
};

const findSignIn = async (auth, uid) => {
  try {
    return await auth.getUser(uid);
  } catch (error) {
    if (error.code === 'auth/user-not-found') {
      return null;
    }

    throw error;
  }
};

const saveSignIn = async (auth, signIn) => {
  const existingSignIn = await findSignIn(auth, signIn.uid);

  if (!existingSignIn) {
    await createSignIn(auth, signIn);
    return;
  }

  // The password is left alone, because setting it signs out every open app.
  await auth.updateUser(signIn.uid, signIn);
};

export const saveSeedSignIns = (auth) =>
  Promise.all(
    people.map(({ key, email, displayName }) =>
      saveSignIn(auth, {
        uid: toSeedId(key),
        email,
        emailVerified: true,
        displayName,
        photoURL: describeSeedPhotoFile(toSeedId(key), 'avatar').downloadUrl,
      }),
    ),
  );
