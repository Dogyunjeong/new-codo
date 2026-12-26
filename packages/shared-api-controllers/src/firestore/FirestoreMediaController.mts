import { getDownloadURL, ref as storageRef, uploadBytes } from 'firebase/storage';
import { runInSequence } from './chunks.mts';
import { FirestoreBaseController, requireUid } from './FirestoreContext.mts';
import { deleteStoredPhotos } from './storedPhotos.mts';
import { FileTypes } from './types.mts';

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

/** Uploads photos to `media/{uid}/` in Firebase Storage. */
export class FirestoreMediaController extends FirestoreBaseController {
  public uploadPhoto = async (localPhotoUri: string): Promise<FileTypes.UploadedMediaFile> => {
    const uid = requireUid(this.ctx);
    const storageKey = `media/${uid}/${Date.now()}-${Math.random().toString(36).slice(2)}`;
    const photoRef = storageRef(this.ctx.storage, storageKey);

    const response = await fetch(localPhotoUri);
    const blob = await response.blob();
    await uploadBytes(photoRef, blob, { contentType: getPhotoType(localPhotoUri, blob) });
    const downloadUrl = await getDownloadURL(photoRef);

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
      await this.deletePhotos(uploadedPhotos);
      throw error;
    }

    return uploadedPhotos;
  };

  /** Clean up uploads that ended up unused. */
  public deletePhotos = async (photos: FileTypes.UploadedMediaFile[]): Promise<void> =>
    deleteStoredPhotos(this.ctx, photos);
}

export default FirestoreMediaController;
