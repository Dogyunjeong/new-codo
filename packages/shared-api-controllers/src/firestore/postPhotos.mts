import { FileTypes, type ProgressPost } from './types.mts';

export const getPhotoUrls = (post: ProgressPost): string[] =>
  (post.mediaFiles ?? [])
    .filter((mediaFile) => mediaFile.type === FileTypes.MediaType.IMAGE)
    .map((mediaFile) => mediaFile.originalUrl ?? mediaFile.gcsUrl)
    .filter((photoUrl): photoUrl is string => Boolean(photoUrl));

/** Which of the uploaded photos the post does not use; all of them when there is no post. */
export const getPhotosNotInPost = (
  photos: FileTypes.UploadedMediaFile[],
  post: ProgressPost | null,
): FileTypes.UploadedMediaFile[] => {
  const usedStorageKeys = new Set(post?.mediaFiles?.map((photo) => photo.uploadedGCSKey));
  return photos.filter((photo) => !usedStorageKeys.has(photo.uploadedGCSKey));
};
