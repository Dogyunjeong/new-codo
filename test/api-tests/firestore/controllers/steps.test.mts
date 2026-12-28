import { FirestoreMediaController } from '@base/shared-api-controllers/firestore';
import { describe, expect, it } from 'vitest';
import { daysAgo } from '../support/daysAgo.mts';
import { setUpEmulatorUsers } from '../support/emulatorUsers.mts';
import { createJourneyWithStep, stepRequest } from '../support/journeyWithStep.mts';
import { keepPhotoUnchanged } from '../support/keepPhotoUnchanged.mts';

const createUsers = setUpEmulatorUsers();

const PIXEL_PNG =
  'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==';

describe.concurrent('steps', () => {
  it('raises the step count of both the journey and the user, and lowers them on delete', async () => {
    const [owner] = await createUsers('owner');
    const { journeyId, step } = await createJourneyWithStep(owner);
    const secondStep = await owner.posts.createStep(stepRequest(journeyId));

    expect(secondStep.journey?.stepsCount).toBe(2);
    expect((await owner.profiles.getProfile(owner.uid))?.stepsCount).toBe(2);
    expect((await owner.profiles.getJourneySummary(journeyId))?.activity).toBe('active');

    await owner.posts.deleteStep(step.id);
    expect((await owner.profiles.getJourneySummary(journeyId))?.stepsCount).toBe(1);
    expect((await owner.profiles.getProfile(owner.uid))?.stepsCount).toBe(1);
    expect(await owner.posts.getStep(step.id)).toBeNull();

    await owner.posts.deleteStep(secondStep.id);
    const emptyJourney = await owner.profiles.getJourneySummary(journeyId);
    expect(emptyJourney).toMatchObject({ stepsCount: 0, activity: 'ongoing' });
  });

  it('returns every detail a card needs', async () => {
    const [owner, reader] = await createUsers('owner', 'reader');
    const { journeyId, step } = await createJourneyWithStep(owner, {
      hashtags: ['Morning Run', '#5K', '5k'],
      linkUrl: 'example.com/route',
      moment: 'down',
      isMilestone: true,
    });

    const username = (await owner.profiles.getProfile(owner.uid))?.username;
    const { createdAt, ...details } = (await reader.posts.getStep(step.id)) ?? {};
    expect(createdAt).toBeInstanceOf(Date);
    expect(details).toEqual({
      id: step.id,
      author: { userId: owner.uid, displayName: 'owner', username },
      journey: {
        journeyId,
        title: `Morning runs ${owner.uid}`,
        category: 'health',
        stepsCount: 1,
        lastStepAt: createdAt,
        isPrivate: false,
      },
      isPrivate: false,
      content: 'Ran five kilometres before breakfast.',
      photoUrls: [],
      linkUrl: 'https://example.com/route',
      hashtags: ['#morningrun', '#5k'],
      moment: 'down',
      isMilestone: true,
      inspiredBy: null,
      happenedAt: createdAt,
      likesCount: 0,
      commentsCount: 0,
      isLikedByMe: false,
      isSavedByMe: false,
    });
  });

  it('puts a step about an earlier day at that day in its journey, but first in lists', async () => {
    const [owner, reader] = await createUsers('owner', 'reader');
    const { journeyId, step: stepOfToday } = await createJourneyWithStep(owner);
    const createAt = (happenedAt: Date) =>
      owner.posts.createStep(stepRequest(journeyId, { happenedAt }));
    const pastStep = await createAt(daysAgo(3));

    expect(pastStep.happenedAt.toDateString()).toBe(daysAgo(3).toDateString());
    expect((await reader.profiles.getJourneySummary(journeyId))?.lastStepAt).toEqual(
      stepOfToday.happenedAt,
    );
    expect(await reader.posts.getStepsByJourney(journeyId)).toMatchObject([
      { id: stepOfToday.id },
      { id: pastStep.id },
    ]);
    expect(await reader.posts.getStepsByUser(owner.uid)).toMatchObject([
      { id: pastStep.id },
      { id: stepOfToday.id },
    ]);
    await expect(createAt(daysAgo(-2))).rejects.toThrow('in the future');
  });

  it('uploads photos others can open, makes the first one the cover, and deletes them', async () => {
    const [owner, reader] = await createUsers('owner', 'reader');
    const mediaFiles = await owner.media.uploadPhotos([PIXEL_PNG, PIXEL_PNG]);
    const { journeyId, step } = await createJourneyWithStep(owner, { mediaFiles });
    const [coverUrl] = step.photoUrls;

    expect((await reader.posts.getStep(step.id))?.photoUrls).toHaveLength(2);
    expect((await fetch(coverUrl)).headers.get('content-type')).toBe('image/png');
    expect((await reader.profiles.getJourneySummary(journeyId))?.coverImageUrl).toBe(coverUrl);

    await owner.posts.deleteStep(step.id);
    expect((await fetch(coverUrl)).ok).toBe(false);
    expect((await owner.profiles.getJourneySummary(journeyId))?.coverImageUrl).toBeUndefined();
  });

  it('uploads the copy without hidden data, never the photo itself', async () => {
    const [owner] = await createUsers('owner');
    const media = new FirestoreMediaController(owner, async () => PIXEL_PNG);
    const photoWithLocation = `data:image/jpeg;base64,${btoa('GPS 52.5, 13.4')}`;
    const [{ originalUrl }] = await media.uploadPhotos([photoWithLocation]);

    const response = await fetch(originalUrl);
    expect(response.headers.get('content-type')).toBe('image/png');
    expect(Buffer.from(await response.arrayBuffer()).toString('base64')).toBe(
      PIXEL_PNG.split(',')[1],
    );
  });

  it('uploads nothing when the hidden data cannot be removed', async () => {
    const [owner] = await createUsers('owner');
    const media = new FirestoreMediaController(owner, async () => {
      throw new Error('This photo cannot be read');
    });

    await expect(media.uploadPhotos([PIXEL_PNG])).rejects.toThrow('cannot be read');
  });

  it('refuses an upload when somebody else signed in before it finished', async () => {
    const [owner] = await createUsers('owner');
    const signedInUids = [owner.uid, 'next-user'];
    const media = new FirestoreMediaController(
      { ...owner, getCurrentUid: () => signedInUids.shift() ?? null },
      keepPhotoUnchanged,
    );

    await expect(media.uploadPhotos([PIXEL_PNG])).rejects.toThrow('signed-in user changed');
  });

  it('copies the inspiring step and lists the new one as related', async () => {
    const [inspirer, follower] = await createUsers('inspirer', 'follower');
    const inspirerProfile = await inspirer.profiles.getProfile(inspirer.uid);
    const { step: inspiringStep } = await createJourneyWithStep(inspirer, {
      content: 'a'.repeat(300),
    });
    const { step } = await createJourneyWithStep(follower, {
      inspiredFromStepId: inspiringStep.id,
    });

    expect(step.inspiredBy).toEqual({
      stepId: inspiringStep.id,
      authorId: inspirer.uid,
      authorUsername: inspirerProfile?.username,
      authorDisplayName: 'inspirer',
      excerpt: `${'a'.repeat(120)}…`,
    });
    expect((await follower.posts.getRelatedSteps()).map(({ id }) => id)).toEqual([step.id]);
    expect(await inspirer.posts.getRelatedSteps()).toEqual([]);
  });

  it('returns a new step exactly as it is read later', async () => {
    const [owner] = await createUsers('owner');
    const { journeyId } = await createJourneyWithStep(owner);
    const { createdAt, ...newStep } = await owner.posts.createStep(
      stepRequest(journeyId, { hashtags: ['Run'] }),
    );
    const { createdAt: storedAt, ...storedStep } = (await owner.posts.getStep(newStep.id)) ?? {};

    expect(newStep).toEqual(storedStep);
    expect(createdAt).toEqual(storedAt);
  });

  it('says why an inspiring step cannot be quoted', async () => {
    const [inspirer, follower] = await createUsers('inspirer', 'follower');
    const { step: deletedStep } = await createJourneyWithStep(inspirer);
    const { step: othersPrivateStep } = await createJourneyWithStep(inspirer, { isPrivate: true });
    const { step: ownPrivateStep, journeyId: privateJourneyId } = await createJourneyWithStep(
      follower,
      { isPrivate: true },
    );
    const { journeyId: publicJourneyId } = await createJourneyWithStep(follower);
    await inspirer.posts.deleteStep(deletedStep.id);
    const quote = (journeyId: string, inspiredFromStepId: string) =>
      follower.posts.createStep(stepRequest(journeyId, { inspiredFromStepId }));

    await expect(quote(publicJourneyId, deletedStep.id)).rejects.toMatchObject({
      name: 'StepInspirationError',
      code: 'missing',
    });
    await expect(quote(publicJourneyId, othersPrivateStep.id)).rejects.toMatchObject({
      code: 'missing',
    });
    await expect(quote(publicJourneyId, ownPrivateStep.id)).rejects.toMatchObject({
      code: 'private',
    });
    const privateStep = await quote(privateJourneyId, ownPrivateStep.id);
    expect(privateStep.inspiredBy?.stepId).toBe(ownPrivateStep.id);
  });

  it('refuses text over 500 characters, an empty step, a bad link and a missing journey', async () => {
    const [owner] = await createUsers('owner');
    const { journeyId } = await createJourneyWithStep(owner);
    const create = (overrides: Parameters<typeof stepRequest>[1]) =>
      owner.posts.createStep(stepRequest(journeyId, overrides));

    await expect(create({ content: 'a'.repeat(501) })).rejects.toThrow('longer than 500');
    await expect(create({ content: '  ' })).rejects.toThrow('empty');
    await expect(create({ linkUrl: 'javascript:alert(1)' })).rejects.toThrow('web address');
    await expect(create({ journeyId: 'missing' })).rejects.toThrow('Journey not found');
    expect((await owner.profiles.getProfile(owner.uid))?.stepsCount).toBe(1);
  });
});
