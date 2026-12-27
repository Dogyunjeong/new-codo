import { StepInspirationError } from '@base/shared-api-controllers/firestore';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { PostService, type CreateStepInput } from './PostService';

const { mediaController, postController } = vi.hoisted(() => ({
  mediaController: { uploadPhotos: vi.fn(), deletePhotos: vi.fn() },
  postController: { createStep: vi.fn(), getPhotosNotInStep: vi.fn() },
}));

vi.mock('./api/ApiClientManager', () => ({
  ApiClientManager: { getInstance: () => ({ mediaController, postController }) },
}));
vi.mock('./AuthService', () => ({ AuthService: { getInstance: () => ({}) } }));
vi.mock('./ProfileService', () => ({ ProfileService: { getInstance: () => ({}) } }));
vi.mock('../utils/enrichPosts', () => ({ enrichPostsWithAuthors: vi.fn() }));

const uploadedPhotos = [{ uploadedGCSKey: 'media/me/one' }, { uploadedGCSKey: 'media/me/two' }];
const lostAnswer = new Error('answer lost');
const refusal = new StepInspirationError('missing');

const input: CreateStepInput = {
  stepId: 'step-1',
  journeyId: 'journey-1',
  content: 'Ran five kilometres.',
  localPhotoUris: ['file:///one.jpg', 'file:///two.jpg'],
  moment: 'up',
  isMilestone: false,
  hashtags: [],
};

const createStep = (overrides: Partial<CreateStepInput> = {}) =>
  PostService.getInstance().createStep({ ...input, ...overrides });

describe('PostService.createStep', () => {
  beforeEach(() => {
    vi.resetAllMocks();
    vi.spyOn(console, 'warn').mockImplementation(() => undefined);
    mediaController.uploadPhotos.mockResolvedValue(uploadedPhotos);
    mediaController.deletePhotos.mockResolvedValue(undefined);
  });

  it('saves the step under the given id with its uploaded photos', async () => {
    postController.createStep.mockResolvedValue({ id: 'step-1' });

    await expect(createStep()).resolves.toEqual({ id: 'step-1' });

    const { localPhotoUris, ...step } = input;
    expect(mediaController.uploadPhotos).toHaveBeenCalledWith(localPhotoUris);
    expect(postController.createStep).toHaveBeenCalledWith({ ...step, mediaFiles: uploadedPhotos });
    expect(postController.getPhotosNotInStep).not.toHaveBeenCalled();
    expect(mediaController.deletePhotos).not.toHaveBeenCalled();
  });

  it('after a refusal, deletes only the photos that the server says the step does not show', async () => {
    postController.createStep.mockRejectedValue(refusal);
    postController.getPhotosNotInStep.mockResolvedValue([uploadedPhotos[1]]);

    await expect(createStep()).rejects.toBe(refusal);

    await vi.waitFor(() =>
      expect(mediaController.deletePhotos).toHaveBeenCalledWith([uploadedPhotos[1]]),
    );
    expect(mediaController.deletePhotos).toHaveBeenCalledTimes(1);
    expect(postController.getPhotosNotInStep).toHaveBeenCalledWith('step-1', uploadedPhotos);
  });

  it('keeps every photo when the server cannot be asked', async () => {
    postController.createStep.mockRejectedValue(refusal);
    postController.getPhotosNotInStep.mockRejectedValue(new Error('offline'));

    await expect(createStep()).rejects.toBe(refusal);

    await vi.waitFor(() => expect(console.warn).toHaveBeenCalled());
    expect(mediaController.deletePhotos).not.toHaveBeenCalled();
  });

  it('reports the failure without waiting for the photo check', async () => {
    postController.createStep.mockRejectedValue(refusal);
    postController.getPhotosNotInStep.mockReturnValue(new Promise(() => undefined));

    await expect(createStep()).rejects.toBe(refusal);
  });

  it('keeps every photo after a lost answer, because the save may still arrive', async () => {
    postController.createStep.mockRejectedValue(lostAnswer);

    await expect(createStep()).rejects.toBe(lostAnswer);

    expect(postController.getPhotosNotInStep).not.toHaveBeenCalled();
    expect(mediaController.deletePhotos).not.toHaveBeenCalled();
  });

  it('asks nothing when the step has no photos', async () => {
    mediaController.uploadPhotos.mockResolvedValue([]);
    postController.createStep.mockRejectedValue(refusal);

    await expect(createStep({ localPhotoUris: [] })).rejects.toBe(refusal);

    expect(postController.getPhotosNotInStep).not.toHaveBeenCalled();
  });
});
