import { describe, expect, it, vi } from 'vitest';
import {
  runFewAtOnce,
  runInSequence,
  splitIntoChunks,
} from '../../../../packages/shared-api-controllers/src/firestore/chunks.mts';

const createNumbers = (count: number): number[] =>
  Array.from({ length: count }, (_, index) => index);

/** A step that remembers which items it finished, and how many ran at the same time. */
const createTrackedStep = () => {
  const finishedItems: number[] = [];
  let runningCount = 0;
  let highestRunningCount = 0;

  const runStep = async (item: number): Promise<void> => {
    runningCount += 1;
    highestRunningCount = Math.max(highestRunningCount, runningCount);
    await Promise.resolve();
    runningCount -= 1;
    finishedItems.push(item);
  };

  return { runStep, finishedItems, getHighestRunningCount: () => highestRunningCount };
};

const createStepThatFailsFor = (failingItem: number) =>
  vi.fn(async (item: number): Promise<void> => {
    if (item === failingItem) {
      throw new Error('failed');
    }
  });

describe('splitting a list into chunks', () => {
  it.each<[number, number[]]>([
    [0, []],
    [3, [3]],
    [4, [4]],
    [9, [4, 4, 1]],
  ])('splits %i items into chunks of %j', (itemCount, chunkSizes) => {
    const items = createNumbers(itemCount);
    const chunks = splitIntoChunks(items, 4);

    expect(chunks.map((chunk) => chunk.length)).toEqual(chunkSizes);
    expect(chunks.flat()).toEqual(items);
  });
});

describe('running a step for every item', () => {
  it('goes one by one in sequence', async () => {
    const { runStep, finishedItems, getHighestRunningCount } = createTrackedStep();

    await runInSequence(createNumbers(5), runStep);
    expect(finishedItems).toEqual(createNumbers(5));
    expect(getHighestRunningCount()).toBe(1);
  });

  it('starts nothing more in sequence after a failure', async () => {
    const runStep = createStepThatFailsFor(1);

    await expect(runInSequence(createNumbers(5), runStep)).rejects.toThrow('failed');
    expect(runStep).toHaveBeenCalledTimes(2);
  });

  it('runs at most 10 at the same time', async () => {
    const { runStep, finishedItems, getHighestRunningCount } = createTrackedStep();

    await runFewAtOnce(createNumbers(25), runStep);
    expect(finishedItems).toEqual(createNumbers(25));
    expect(getHighestRunningCount()).toBe(10);
  });

  it('does not start the next 10 after a failure', async () => {
    const runStep = createStepThatFailsFor(3);

    await expect(runFewAtOnce(createNumbers(25), runStep)).rejects.toThrow('failed');
    expect(runStep).toHaveBeenCalledTimes(10);
  });
});
