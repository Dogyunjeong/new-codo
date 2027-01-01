import { FirebaseError } from 'firebase/app';
import { ref, type StorageReference } from 'firebase/storage';
import { afterAll, beforeEach, describe, expect, it, vi } from 'vitest';
import {
  deleteMediaFolder,
  limitStorageRetries,
} from '../../../../packages/shared-api-controllers/src/firestore/mediaFolder.mts';
import { createUnreachableFirebase } from '../support/unreachableFirebase.mts';

const mocks = vi.hoisted(() => ({ deleteObject: vi.fn(), listAll: vi.fn() }));

vi.mock('firebase/storage', async (importOriginal) => ({
  ...(await importOriginal<object>()),
  ...mocks,
}));

const firebase = createUnreachableFirebase();

/** What Storage lists for each folder: only what is right inside it. */
const FOLDERS: Record<string, { files: string[]; subfolders: string[] }> = {
  'media/leaver': { files: ['photo.png', 'avatar.png'], subfolders: ['old'] },
  'media/leaver/old': { files: [], subfolders: ['2024'] },
  'media/leaver/old/2024': { files: ['step.png'], subfolders: [] },
};

const ALL_FILES = [
  'media/leaver/photo.png',
  'media/leaver/avatar.png',
  'media/leaver/old/2024/step.png',
];

const listFolder = async (folder: StorageReference) => {
  const { files, subfolders } = FOLDERS[folder.fullPath];
  const toRefs = (names: string[]) => names.map((name) => ref(folder, name));

  return { items: toRefs(files), prefixes: toRefs(subfolders) };
};

const getRequestedPaths = (): string[] =>
  mocks.deleteObject.mock.calls.map(([file]) => file.fullPath);

beforeEach(() => {
  vi.resetAllMocks();
  mocks.listAll.mockImplementation(listFolder);
});

afterAll(() => firebase.dispose());

describe('deleting all photos of a user', () => {
  it('goes through the nested folders too', async () => {
    expect(await deleteMediaFolder(firebase, 'leaver')).toBe(true);
    expect(getRequestedPaths()).toEqual(ALL_FILES);
  });

  it('finds nothing in an empty folder', async () => {
    mocks.listAll.mockResolvedValue({ items: [], prefixes: [] });

    expect(await deleteMediaFolder(firebase, 'leaver')).toBe(false);
    expect(mocks.deleteObject).not.toHaveBeenCalled();
  });

  it('goes on when a photo is already gone', async () => {
    mocks.deleteObject.mockRejectedValueOnce(
      new FirebaseError('storage/object-not-found', 'Not there'),
    );

    expect(await deleteMediaFolder(firebase, 'leaver')).toBe(true);
    expect(getRequestedPaths()).toEqual(ALL_FILES);
  });

  it('asks before every photo who is signed in', async () => {
    const accountChanged = new Error('Another account is signed in');
    const getCurrentUid = vi
      .fn<() => string>()
      .mockReturnValueOnce('leaver')
      .mockImplementation(() => {
        throw accountChanged;
      });

    await expect(deleteMediaFolder({ ...firebase, getCurrentUid }, 'leaver')).rejects.toBe(
      accountChanged,
    );
    expect(getRequestedPaths()).toEqual(['media/leaver/photo.png']);
  });

  it.each(['listAll', 'deleteObject'] as const)('fails when %s is refused', async (request) => {
    const refused = new FirebaseError('storage/unauthorized', 'Refused by the rules');
    mocks[request].mockRejectedValue(refused);

    await expect(deleteMediaFolder(firebase, 'leaver')).rejects.toBe(refused);
    expect(mocks[request]).toHaveBeenCalledOnce();
  });

  it.each(['listAll', 'deleteObject'] as const)(
    'fails with the code of Firestore when %s gets no connection',
    async (request) => {
      mocks[request].mockRejectedValue(
        new FirebaseError('storage/retry-limit-exceeded', 'Tried for too long'),
      );

      await expect(deleteMediaFolder(firebase, 'leaver')).rejects.toMatchObject({
        code: 'unavailable',
      });
    },
  );
});

it('Storage stops trying after 10 seconds instead of minutes', () => {
  limitStorageRetries(firebase.storage);

  expect(firebase.storage.maxUploadRetryTime).toBe(10_000);
  expect(firebase.storage.maxOperationRetryTime).toBe(10_000);
});
