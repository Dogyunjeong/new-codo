import { randomUUID } from 'node:crypto';
import { writeDocuments } from '../../support/storedDocuments';
import {
  type InspiringStep,
  type TestStep,
  toFollowDocument,
  toJourneyDocument,
  toStepDocument,
} from '../../support/testDocuments';
import { createTestPerson, deleteTestPeople, type TestPerson } from '../../support/testPeople';

interface TestJourney {
  journeyId: string;
  owner: TestPerson;
  title: string;
  category: string;
  isPrivate: boolean;
}

interface NewStep {
  journey: TestJourney;
  content: string;
  createdAt: Date;
}

interface StepOptions {
  count?: number;
  /** When the first step was made; each next one is a minute older. */
  newestAt?: Date;
  /** The steps quote this one. */
  inspiredBy?: InspiringStep;
}

const MINUTE_IN_MS = 60 * 1000;

/**
 * Old enough to stay behind everybody else's steps in For You, so one test's
 * steps never push another test's step off the first page.
 */
const LONG_AGO = new Date('2020-06-01T12:00:00Z');

const getStepTime = (newestAt: Date, index: number): Date =>
  new Date(newestAt.getTime() - index * MINUTE_IN_MS);

const saveSteps = async (newSteps: NewStep[], inspiredBy?: InspiringStep): Promise<TestStep[]> => {
  const steps = newSteps.map((newStep) => ({ ...newStep, stepId: randomUUID() }));

  await writeDocuments(
    steps.map(({ stepId, journey, content, createdAt }) =>
      toStepDocument({
        stepId,
        authorId: journey.owner.userId,
        journey,
        isPrivate: journey.isPrivate,
        content,
        inspiredBy,
        createdAt,
      }),
    ),
  );

  return steps.map(({ stepId, content }) => ({ stepId, content }));
};

/** Makes people and steps that belong to one test alone, and removes them again. */
export class FeedData {
  private readonly people: TestPerson[] = [];

  createPerson = async (displayName: string): Promise<TestPerson> => {
    const person = await createTestPerson(displayName);
    this.people.push(person);

    return person;
  };

  createJourney = async (
    owner: TestPerson,
    { category = 'other', isPrivate = false }: { category?: string; isPrivate?: boolean } = {},
  ): Promise<TestJourney> => {
    const journey = {
      journeyId: randomUUID(),
      title: `${owner.displayName}'s journey`,
      category,
      isPrivate,
    };

    await writeDocuments([
      toJourneyDocument({
        ...journey,
        ownerId: owner.userId,
        lastStepAt: LONG_AGO,
        createdAt: LONG_AGO,
      }),
    ]);

    return { ...journey, owner };
  };

  /** In one journey, newest first. Home shows only the newest as a story. */
  createSteps = (
    journey: TestJourney,
    { count = 1, newestAt = LONG_AGO, inspiredBy }: StepOptions = {},
  ): Promise<TestStep[]> =>
    saveSteps(
      Array.from({ length: count }, (_, index) => ({
        journey,
        content: `Step ${index + 1} of ${count} by ${journey.owner.username}`,
        createdAt: getStepTime(newestAt, index),
      })),
      inspiredBy,
    );

  /** Each in a journey of its own, newest first, so Home shows a story for every one. */
  createStepsInSeparateJourneys = async (
    owner: TestPerson,
    { count, newestAt = LONG_AGO }: { count: number; newestAt?: Date },
  ): Promise<TestStep[]> => {
    const journeys = await Promise.all(
      Array.from({ length: count }, () => this.createJourney(owner)),
    );

    return saveSteps(
      journeys.map((journey, index) => ({
        journey,
        content: `The step in journey ${index + 1} of ${count} by ${owner.username}`,
        createdAt: getStepTime(newestAt, index),
      })),
    );
  };

  /** Leaves the comment count that the step stores as it is. */
  createComment = async (
    author: TestPerson,
    { stepId }: TestStep,
    content: string,
  ): Promise<void> => {
    const commentId = randomUUID();
    const now = new Date();

    await writeDocuments([
      {
        path: `posts/${stepId}/comments/${commentId}`,
        data: {
          id: commentId,
          userId: author.userId,
          postId: stepId,
          postType: 'progress_post',
          content,
          mediaFiles: [],
          hashtags: [],
          createdAt: now,
          updatedAt: now,
        },
      },
    ]);
  };

  follow = (follower: TestPerson, followed: TestPerson): Promise<void> =>
    writeDocuments([toFollowDocument(follower.userId, followed.userId)]);

  /** Also removes what the app itself added to this test's people and steps. */
  removeAll = (): Promise<void> => deleteTestPeople(this.people);
}
