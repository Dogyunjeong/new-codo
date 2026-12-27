import { FileTypes } from '@base/shared-types';

export const toPhotoUrl = (name: string): string => `https://example.com/${name}.png`;

/** Uploaded photos as a step stores them. The files themselves do not exist. */
export const toPhotos = (...names: string[]): FileTypes.UploadedMediaFile[] =>
  names.map((name) => ({
    type: FileTypes.MediaType.IMAGE,
    originalUrl: toPhotoUrl(name),
    gcsUrl: toPhotoUrl(name),
    uploadedGCSKey: `media/test/${name}`,
  }));
