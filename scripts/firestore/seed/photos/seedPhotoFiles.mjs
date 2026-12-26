import { createHash } from 'node:crypto';
import { STORAGE_BUCKET, STORAGE_EMULATOR_URL } from '../../shared/emulatorConnection.mjs';
import { toSeedId } from '../seedIds.mjs';

/** The same path always gets the same token, so photo links survive a second run. */
const createDownloadToken = (storagePath) => {
  const hash = createHash('sha256').update(storagePath).digest('hex');
  return [
    hash.slice(0, 8),
    hash.slice(8, 12),
    hash.slice(12, 16),
    hash.slice(16, 20),
    hash.slice(20, 32),
  ].join('-');
};

/** Where a seed photo is stored and the link that opens it without signing in. */
export const describeSeedPhotoFile = (ownerId, photoKey) => {
  const storagePath = `media/${ownerId}/${toSeedId(photoKey)}.png`;
  const downloadToken = createDownloadToken(storagePath);
  const objectUrl = `${STORAGE_EMULATOR_URL}/v0/b/${STORAGE_BUCKET}/o/${encodeURIComponent(storagePath)}`;

  return {
    storagePath,
    downloadToken,
    downloadUrl: `${objectUrl}?alt=media&token=${downloadToken}`,
  };
};
