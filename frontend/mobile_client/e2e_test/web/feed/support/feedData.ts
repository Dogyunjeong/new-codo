import { randomUUID } from 'node:crypto';
import type { SignInCredentials } from '../../helpers/signIn';
import {
  createSignIn,
  deleteCollections,
  deleteDocuments,
  deleteSignIn,
  type DocumentToWrite,
  listStepPathsOfUser,
  writeDocuments,
} from './emulatorAdmin';

export interface TestPerson extends SignInCredentials {
  userId: string;
  username: string;
  displayName: string;
}

export interface TestJourney {
  journeyId: string;
  owner: TestPerson;
  title: string;
  category: string;
  isPrivate: boolean;
}

export interface TestStep {
  stepId: string;
  content: string;
}

interface StepOptions {
  count?: number;
  /** When the first step was made; each next one is a minute older. */
  newestAt?: Date;
  /** The steps quote this one. */
  inspiredBy?: { step: TestStep; author: TestPerson };
}

const MINUTE_IN_MS = 60 * 1000;

/**
 * Old enough to stay behind everybody else's steps in For You, so one test's
 * steps never push another test's step off the first page.
 */
const LONG_AGO = new Date('2020-06-01T12:00:00Z');

const createUniqueKey = (): string => randomUUID().replaceAll('-', '').slice(0, 12);

/** Steps keep a copy of what they quote, as the app itself stores it. */
const toStoredInspiration = ({ step, author }: NonNullable<StepOptions['inspiredBy']>) => ({
  inspiredFromPostId: step.stepId,
  inspiredBy: {
    stepId: step.stepId,
    authorId: author.userId,
    authorUsername: author.username,
    excerpt: step.content,
  },
});

/** Makes people and steps that belong to one test alone, and removes them again. */
export class FeedData {
  private readonly userIds: string[] = [];
  private readonly usernames: string[] = [];
  private readonly journeyIds: string[] = [];
  private readonly stepIds: string[] = [];
  private readonly followPaths: string[] = [];

  /** What each of this test's people may have reported or blocked in the app. */
  private getSafetyPaths = (): string[] =>
    this.userIds.flatMap((userId) => [
      ...this.stepIds.map((stepId) => `reports/${userId}_${stepId}`),
      ...this.userIds.map((otherUserId) => `blocks/${userId}_${otherUserId}`),
    ]);

  createPerson = async (
    displayName: string,
    { interests = [] }: { interests?: string[] } = {},
  ): Promise<TestPerson> => {
    const username = `e2e_${createUniqueKey()}`;
    const email = `${username}@example.com`;
    const password = 'password123';
    const userId = await createSignIn(email, password);
    this.userIds.push(userId);
    this.usernames.push(username);
    const now = new Date();

    await writeDocuments([
      {
        path: `users/${userId}`,
        data: {
          id: userId,
          username,
          isUsernameChosen: true,
          displayName,
          displayNameLower: displayName.toLowerCase(),
          bio: '',
          interests,
          isPrivate: false,
          followersCount: 0,
          followingCount: 0,
          journeysCount: 0,
          stepsCount: 0,
          createdAt: now,
          updatedAt: now,
        },
      },
      { path: `usernames/${username}`, data: { userId, createdAt: now } },
      { path: `users/${userId}/private/account`, data: { email, updatedAt: now } },
    ]);

    return { userId, email, password, username, displayName };
  };

  createJourney = async (
    owner: TestPerson,
    { category = 'other', isPrivate = false }: { category?: string; isPrivate?: boolean } = {},
  ): Promise<TestJourney> => {
    const journeyId = `e2e-journey-${createUniqueKey()}`;
    this.journeyIds.push(journeyId);
    const title = `${owner.displayName}'s journey`;

    await writeDocuments([
      {
        path: `journeys/${journeyId}`,
        data: {
          id: journeyId,
          userId: owner.userId,
          title,
          titleLower: title.toLowerCase(),
          description: '',
          category,
          isPrivate,
          stepsCount: 0,
          createdAt: LONG_AGO,
          updatedAt: LONG_AGO,
          lastStepAt: LONG_AGO,
        },
      },
    ]);

    return { journeyId, owner, title, category, isPrivate };
  };

  /** Newest first, as a feed shows them. */
  createSteps = async (
    journey: TestJourney,
    { count = 1, newestAt = LONG_AGO, inspiredBy }: StepOptions = {},
  ): Promise<TestStep[]> => {
    const steps = Array.from({ length: count }, (_, index) => ({
      stepId: `e2e-step-${createUniqueKey()}`,
      content: `Step ${index + 1} of ${count} by ${journey.owner.username}`,
    }));
    this.stepIds.push(...steps.map(({ stepId }) => stepId));

    await writeDocuments(
      steps.map(({ stepId, content }, index): DocumentToWrite => {
        const createdAt = new Date(newestAt.getTime() - index * MINUTE_IN_MS);
        return {
          path: `posts/${stepId}`,
          data: {
            id: stepId,
            userId: journey.owner.userId,
            journeyId: journey.journeyId,
            journeyTitle: journey.title,
            journeyCategory: journey.category,
            isPrivate: journey.isPrivate,
            content,
            mediaFiles: [],
            hashtags: [],
            isMilestone: false,
            moment: null,
            ...(inspiredBy && toStoredInspiration(inspiredBy)),
            likesCount: 0,
            commentsCount: 0,
            happenedAt: createdAt,
            createdAt,
            updatedAt: createdAt,
          },
        };
      }),
    );

    return steps;
  };

  /** Leaves the comment count that the step stores as it is. */
  createComment = async (author: TestPerson, { stepId }: TestStep, content: string): Promise<void> => {
    const commentId = createUniqueKey();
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

  follow = async (follower: TestPerson, following: TestPerson): Promise<void> => {
    const path = `follows/${follower.userId}_${following.userId}`;
    this.followPaths.push(path);

    await writeDocuments([
      {
        path,
        data: {
          followerId: follower.userId,
          followingId: following.userId,
          createdAt: new Date(),
        },
      },
    ]);
  };

  /** Also removes what the app itself added to this test's people and steps. */
  removeAll = async (): Promise<void> => {
    const stepPathsOfPeople = await Promise.all(this.userIds.map(listStepPathsOfUser));
    await deleteCollections([
      ...this.stepIds.flatMap((stepId) => [`posts/${stepId}/likes`, `posts/${stepId}/comments`]),
      ...this.userIds.flatMap((userId) => [`users/${userId}/savedSteps`, `users/${userId}/private`]),
    ]);
    await deleteDocuments([
      ...this.stepIds.map((stepId) => `posts/${stepId}`),
      ...stepPathsOfPeople.flat(),
      ...this.journeyIds.map((journeyId) => `journeys/${journeyId}`),
      ...this.userIds.map((userId) => `users/${userId}`),
      ...this.usernames.map((username) => `usernames/${username}`),
      ...this.followPaths,
      ...this.getSafetyPaths(),
    ]);
    await Promise.all(this.userIds.map(deleteSignIn));
  };
}
