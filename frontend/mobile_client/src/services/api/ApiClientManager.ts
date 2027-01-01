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
  type FirestoreContext,
} from '@base/shared-api-controllers/firestore';
import {
  getFirebaseAuth,
  getFirestoreInstance,
  getStorageInstance,
} from '../firebase/firebase.init';
import { removePhotoMetadata } from '../photos/removePhotoMetadata';

/** Holds the one set of data controllers. They talk to Firebase directly: there is no backend of our own. */
export class ApiClientManager {
  private static instance: ApiClientManager;

  readonly authController: FirestoreAuthController;
  readonly feedController: FirestoreFeedController;
  readonly postController: FirestorePostController;
  readonly profileController: FirestoreProfileController;
  readonly commentController: FirestoreCommentController;
  readonly reactionController: FirestoreReactionController;
  readonly mediaController: FirestoreMediaController;
  readonly safetyController: FirestoreSafetyController;
  readonly usernameController: FirestoreUsernameController;
  readonly accountDeletionController: FirestoreAccountDeletionController;

  private constructor() {
    const context: FirestoreContext = {
      db: getFirestoreInstance(),
      storage: getStorageInstance(),
      getCurrentUid: () => getFirebaseAuth().currentUser?.uid ?? null,
    };

    this.authController = new FirestoreAuthController(context);
    this.feedController = new FirestoreFeedController(context);
    this.postController = new FirestorePostController(context);
    this.profileController = new FirestoreProfileController(context);
    this.commentController = new FirestoreCommentController(context);
    this.reactionController = new FirestoreReactionController(context);
    this.mediaController = new FirestoreMediaController(context, removePhotoMetadata);
    this.safetyController = new FirestoreSafetyController(context);
    this.usernameController = new FirestoreUsernameController(context);
    this.accountDeletionController = new FirestoreAccountDeletionController(context);
  }

  static getInstance(): ApiClientManager {
    if (!ApiClientManager.instance) {
      ApiClientManager.instance = new ApiClientManager();
    }

    return ApiClientManager.instance;
  }
}
