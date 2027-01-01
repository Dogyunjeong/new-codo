import {
  FirestoreAccountDeletionController,
  FirestoreAuthController,
  FirestoreCommentController,
  FirestoreFeedController,
  FirestoreMediaController,
  FirestorePostController,
  FirestoreProfileController,
  FirestoreReactionController,
  FirestoreSafetyController,
  FirestoreUsernameController,
} from '@base/shared-api-controllers/firestore';
import { keepPhotoUnchanged } from './keepPhotoUnchanged.mts';
import { signInNewUser, type SignedInFirebase } from './signedInFirebase.mts';

export interface EmulatorUser extends SignedInFirebase {
  accountDeletion: FirestoreAccountDeletionController;
  auth: FirestoreAuthController;
  comments: FirestoreCommentController;
  feed: FirestoreFeedController;
  media: FirestoreMediaController;
  posts: FirestorePostController;
  profiles: FirestoreProfileController;
  reactions: FirestoreReactionController;
  safety: FirestoreSafetyController;
  usernames: FirestoreUsernameController;
}

/** A new signed-in user with a profile document and the app's real controllers. */
export const createEmulatorUser = async (name: string): Promise<EmulatorUser> => {
  const firebase = await signInNewUser(name);
  const auth = new FirestoreAuthController(firebase);
  await auth.ensureUser({ uid: firebase.uid, email: firebase.email, displayName: name });

  return {
    ...firebase,
    accountDeletion: new FirestoreAccountDeletionController(firebase),
    auth,
    comments: new FirestoreCommentController(firebase),
    feed: new FirestoreFeedController(firebase),
    media: new FirestoreMediaController(firebase, keepPhotoUnchanged),
    posts: new FirestorePostController(firebase),
    profiles: new FirestoreProfileController(firebase),
    reactions: new FirestoreReactionController(firebase),
    safety: new FirestoreSafetyController(firebase),
    usernames: new FirestoreUsernameController(firebase),
  };
};
