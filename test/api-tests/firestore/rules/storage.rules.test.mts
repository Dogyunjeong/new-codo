import { deleteObject, getBytes, getDownloadURL, listAll, ref, uploadBytes } from 'firebase/storage';
import { describe, expect, it } from 'vitest';
import { expectAllowed, expectRefused, signInWithoutProfile } from './rulesFixtures.mts';

const PHOTO = new Uint8Array([137, 80, 78, 71]);
const PNG = { contentType: 'image/png' };
const TEN_MEGABYTES = 10 * 1024 * 1024;

// One request at a time: when the storage emulator answers two rule checks at once,
// it reads both answers as one, and the requests hang until the timeout.
describe('storage', () => {
  it('lets the owner upload, read, list and delete a photo', async () => {
    const owner = await signInWithoutProfile('owner');
    const photo = ref(owner.storage, `media/${owner.uid}/photo.png`);

    await expectAllowed(uploadBytes(photo, PHOTO, PNG));
    await expectAllowed(getBytes(photo));
    await expectAllowed(listAll(ref(owner.storage, `media/${owner.uid}`)));
    await expectAllowed(deleteObject(photo));
  });

  it('refuses everything to other people except the download URL', async () => {
    const [owner, visitor] = await Promise.all([signInWithoutProfile('owner'), signInWithoutProfile('visitor')]);
    const photo = ref(owner.storage, `media/${owner.uid}/photo.png`);
    await uploadBytes(photo, PHOTO, PNG);
    const foreignPhoto = ref(visitor.storage, photo.fullPath);

    await expectRefused(getBytes(foreignPhoto));
    await expectRefused(getDownloadURL(foreignPhoto));
    await expectRefused(listAll(ref(visitor.storage, `media/${owner.uid}`)));
    await expectRefused(uploadBytes(foreignPhoto, PHOTO, PNG));
    await expectRefused(uploadBytes(ref(visitor.storage, `media/${owner.uid}/new.png`), PHOTO, PNG));
    await expectRefused(deleteObject(foreignPhoto));

    const response = await fetch(await getDownloadURL(photo));
    expect(response.status).toBe(200);
  });

  it('refuses files that are not images, are too large, or are outside media', async () => {
    const owner = await signInWithoutProfile('owner');
    const uploadTo = (path: string, bytes: Uint8Array, contentType: string) =>
      uploadBytes(ref(owner.storage, path), bytes, { contentType });

    await expectRefused(uploadTo(`media/${owner.uid}/page.html`, PHOTO, 'text/html'));
    await expectRefused(uploadTo(`media/${owner.uid}/large.png`, new Uint8Array(TEN_MEGABYTES), 'image/png'));
    await expectRefused(uploadTo(`other/${owner.uid}/photo.png`, PHOTO, 'image/png'));
  });
});
