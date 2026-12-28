import { beforeEach, describe, expect, it, vi } from 'vitest';
import { loadRelatedSteps } from './useRelatedSteps';

const { postService } = vi.hoisted(() => ({
  postService: { getStepsInspiredBy: vi.fn() },
}));

vi.mock('../../services/PostService', () => ({
  PostService: { getInstance: () => postService },
}));

describe('loadRelatedSteps', () => {
  beforeEach(() => {
    vi.resetAllMocks();
  });

  it('returns the steps that were inspired by the given step', async () => {
    const relatedSteps = [{ id: 'step-2' }];
    postService.getStepsInspiredBy.mockResolvedValue(relatedSteps);

    await expect(loadRelatedSteps('step-1')).resolves.toEqual({
      relatedSteps,
      isLoading: false,
      hasFailed: false,
    });
    expect(postService.getStepsInspiredBy).toHaveBeenCalledWith('step-1');
  });

  it('reports a failed request without any steps', async () => {
    postService.getStepsInspiredBy.mockRejectedValue(new Error('offline'));

    await expect(loadRelatedSteps('step-1')).resolves.toEqual({
      relatedSteps: [],
      isLoading: false,
      hasFailed: true,
    });
  });
});
