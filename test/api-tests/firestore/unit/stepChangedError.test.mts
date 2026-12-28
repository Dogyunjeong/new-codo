import { describe, expect, it, vi } from 'vitest';
import {
  startOverWhenStepChanged,
  StepChangedError,
} from '../../../../packages/shared-api-controllers/src/firestore/stepChangedError.mts';

const stepChanged = new StepChangedError();

describe('starting over', () => {
  it('goes on until nothing changed meanwhile, and says so to the lookups', async () => {
    const lookUpAndSave = vi
      .fn<(isStartedOver: boolean) => Promise<string>>()
      .mockRejectedValueOnce(stepChanged)
      .mockRejectedValueOnce(stepChanged)
      .mockResolvedValue('saved');

    expect(await startOverWhenStepChanged(lookUpAndSave)).toBe('saved');
    expect(lookUpAndSave.mock.calls).toEqual([[false], [true], [true]]);
  });

  it('gives up on a step that never stops changing', async () => {
    const lookUpAndSave = vi.fn().mockRejectedValue(stepChanged);

    await expect(startOverWhenStepChanged(lookUpAndSave)).rejects.toBe(stepChanged);
    expect(lookUpAndSave).toHaveBeenCalledTimes(5);
  });

  it('passes on every other error at once', async () => {
    const lookUpAndSave = vi.fn().mockRejectedValue(new Error('connection lost'));

    await expect(startOverWhenStepChanged(lookUpAndSave)).rejects.toThrow('connection lost');
    expect(lookUpAndSave).toHaveBeenCalledTimes(1);
  });
});
