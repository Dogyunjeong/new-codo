import { getDownloadURL, ref as storageRef, uploadBytes } from 'firebase/storage';
import { runInSequence } from './chunks.mts';
import {
  FirestoreBaseController,
  requireUid,
  type FirestoreContext,
} from './FirestoreContext.mts';
import { deleteStoredPhotos } from './storedPhotos.mts';
import { FileTypes } from './types.mts';

/**
 * How long Storage starts new tries after a failed one. Firebase's own limit for
 * uploads is 10 minutes. An upload that is slow but running is not cut off.
 */
const MAX_RETRY_TIME_IN_MS = 10_000;

const DEFAULT_PHOTO_TYPE = 'image/jpeg';

const PHOTO_TYPES_BY_EXTENSION: Record<string, string> = {
  gif: 'image/gif',
  heic: 'image/heic',
  heif: 'image/heif',
  png: 'image/png',
  webp: 'image/webp',
};

/** Phones do not always report a type for a local file, and storage rules require one. */
const getPhotoType = (localPhotoUri: string, blob: Blob): string => {
  if (blob.type.startsWith('image/')) {
    return blob.type;
  }

  const extension = localPhotoUri.split('?')[0].split('.').pop()?.toLowerCase() ?? '';
  return PHOTO_TYPES_BY_EXTENSION[extension] ?? DEFAULT_PHOTO_TYPE;
};

/** Returns the address of a copy without location or other hidden data. */
export type RemovePhotoMetadata = (localPhotoUri: string) => Promise<string>;

/**
 * Uploads photos to `media/{uid}/` in Firebase Storage. Other people can open them,
 * so every photo first goes through `removePhotoMetadata`, which the app provides
 * because each platform needs its own way to redraw a photo.
 */
export class FirestoreMediaController extends FirestoreBaseController {
  constructor(
    ctx: FirestoreContext,
    private readonly removePhotoMetadata: RemovePhotoMetadata,
  ) {
    super(ctx);
    ctx.storage.maxUploadRetryTime = MAX_RETRY_TIME_IN_MS;
    ctx.storage.maxOperationRetryTime = MAX_RETRY_TIME_IN_MS;
  }

  /** Throws when somebody else signed in meanwhile, so their data never gets this photo. */
  public uploadPhoto = async (localPhotoUri: string): Promise<FileTypes.UploadedMediaFile> => {
    const uid = requireUid(this.ctx);
    const storageKey = `media/${uid}/${Date.now()}-${Math.random().toString(36).slice(2)}`;
    const photoRef = storageRef(this.ctx.storage, storageKey);

    const cleanPhotoUri = await this.removePhotoMetadata(localPhotoUri);
    const response = await fetch(cleanPhotoUri);
    const blob = await response.blob();
    await uploadBytes(photoRef, blob, { contentType: getPhotoType(cleanPhotoUri, blob) });
    const downloadUrl = await getDownloadURL(photoRef);

    if (this.ctx.getCurrentUid() !== uid) {
      throw new Error('The signed-in user changed during the upload');
    }

    return {
      type: FileTypes.MediaType.IMAGE,
      originalUrl: downloadUrl,
      gcsUrl: downloadUrl,
      uploadedGCSKey: storageKey,
    };
  };

  /**
   * Upload all photos, or none: when one fails, the others are removed again.
   * One at a time: the storage emulator can hang on requests that arrive together.
   */
  public uploadPhotos = async (
    localPhotoUris: string[],
  ): Promise<FileTypes.UploadedMediaFile[]> => {
    const uploadedPhotos: FileTypes.UploadedMediaFile[] = [];

    try {
      await runInSequence(localPhotoUris, async (localPhotoUri) => {
        uploadedPhotos.push(await this.uploadPhoto(localPhotoUri));
      });
    } catch (error) {
      // Not awaited: without a connection it would only hold back the error.
      void this.deletePhotos(uploadedPhotos);
      throw error;
    }

    return uploadedPhotos;
  };

  /** Clean up uploads that ended up unused. Never throws. */
  public deletePhotos = async (photos: FileTypes.UploadedMediaFile[]): Promise<void> =>
    deleteStoredPhotos(this.ctx, photos);
}

export default FirestoreMediaController;
