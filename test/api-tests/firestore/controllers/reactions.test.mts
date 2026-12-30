import { describe, expect, it } from 'vitest';
import { deleteAsAdmin } from '../support/adminAccess.mts';
import { setUpEmulatorUsers } from '../support/emulatorUsers.mts';
import { createJourneyWithStep } from '../support/journeyWithStep.mts';

const createUsers = setUpEmulatorUsers();

describe.concurrent('likes, saves, comments and follows', () => {
  it('likes and unlikes once, however often it is asked', async () => {
    const [owner, reader] = await createUsers('owner', 'reader');
    const { step } = await createJourneyWithStep(owner);

    await reader.reactions.setStepLiked(step.id, true);
    await reader.reactions.setStepLiked(step.id, true);
    expect(await reader.posts.getStep(step.id)).toMatchObject({ likesCount: 1, isLikedByMe: true });
    expect(await owner.posts.getStep(step.id)).toMatchObject({ likesCount: 1, isLikedByMe: false });

    await owner.reactions.setStepLiked(step.id, true);
    expect((await owner.posts.getStep(step.id))?.likesCount).toBe(2);

    await reader.reactions.setStepLiked(step.id, false);
    await reader.reactions.setStepLiked(step.id, false);
    expect(await reader.posts.getStep(step.id)).toMatchObject({ likesCount: 1, isLikedByMe: false });
  });

  it('saves for the user alone, newest save first, and drops steps that disappear', async () => {
    const [owner, reader] = await createUsers('owner', 'reader');
    const { step: firstStep } = await createJourneyWithStep(owner);
    const { step: secondStep, journeyId: secondJourneyId } = await createJourneyWithStep(owner);
    const { step: thirdStep } = await createJourneyWithStep(owner);

    await reader.reactions.setStepSaved(firstStep.id, true);
    await reader.reactions.setStepSaved(secondStep.id, true);
    await reader.reactions.setStepSaved(thirdStep.id, true);
    const savedSteps = await reader.posts.getSavedSteps();
    expect(savedSteps.map(({ id }) => id)).toEqual([thirdStep.id, secondStep.id, firstStep.id]);
    expect(savedSteps.every(({ isSavedByMe }) => isSavedByMe)).toBe(true);
    expect((await owner.posts.getStep(firstStep.id))?.isSavedByMe).toBe(false);

    await owner.posts.deleteStep(thirdStep.id);
    await owner.profiles.updateJourney(secondJourneyId, { isPrivate: true });
    expect((await reader.posts.getSavedSteps()).map(({ id }) => id)).toEqual([firstStep.id]);

    await reader.reactions.setStepSaved(firstStep.id, false);
    expect(await reader.posts.getSavedSteps()).toEqual([]);
  });

  it('adds comments and replies, and lets the author or the step owner delete them', async () => {
    const [owner, reader] = await createUsers('owner', 'reader');
    const { step } = await createJourneyWithStep(owner);

    const comment = await reader.comments.addComment(step.id, ' Keep going! ');
    const reply = await owner.comments.addComment(step.id, 'Thank you', comment.id);
    expect(comment).toMatchObject({ content: 'Keep going!', isMine: true });
    expect(await owner.comments.getComments(step.id)).toMatchObject([
      { id: comment.id, author: { userId: reader.uid, displayName: 'reader' }, isMine: false },
      { id: reply.id, parentCommentId: comment.id, isMine: true },
    ]);
    expect((await owner.posts.getStep(step.id))?.commentsCount).toBe(2);

    await expect(reader.comments.deleteComment(step.id, reply.id)).rejects.toMatchObject({
      code: 'permission-denied',
    });
    await owner.comments.deleteComment(step.id, comment.id);
    await owner.comments.deleteComment(step.id, comment.id);
    expect((await owner.posts.getStep(step.id))?.commentsCount).toBe(1);
    await expect(reader.comments.addComment(step.id, 'a'.repeat(501))).rejects.toThrow('500');
  });

  it('deletes a step that other people liked and commented on', async () => {
    const [owner, reader] = await createUsers('owner', 'reader');
    const { step } = await createJourneyWithStep(owner);
    await reader.reactions.setStepLiked(step.id, true);
    await reader.comments.addComment(step.id, 'Nice');

    await owner.posts.deleteStep(step.id);
    expect(await reader.posts.getStep(step.id)).toBeNull();
  });

  it('follows and unfollows, moving both counts once', async () => {
    const [follower, followed] = await createUsers('follower', 'followed');
    await follower.profiles.followUser(followed.uid);
    await follower.profiles.followUser(followed.uid);

    expect(await follower.profiles.getRelationship(followed.uid)).toMatchObject({
      isFollowing: true,
    });
    expect((await followed.profiles.getProfile(followed.uid))?.followersCount).toBe(1);
    expect((await follower.profiles.getProfile(follower.uid))?.followingCount).toBe(1);
    expect(await followed.profiles.getFollowers(followed.uid)).toMatchObject([
      { userId: follower.uid },
    ]);
    expect(await followed.profiles.getFollowing(follower.uid)).toMatchObject([
      { userId: followed.uid },
    ]);

    await follower.profiles.unfollowUser(followed.uid);
    await follower.profiles.unfollowUser(followed.uid);
    expect((await followed.profiles.getProfile(followed.uid))?.followersCount).toBe(0);
    await expect(follower.profiles.followUser(follower.uid)).rejects.toThrow('yourself');
  });

  it('unfollows someone whose profile is already gone', async () => {
    const [follower, followed] = await createUsers('follower', 'followed');
    await follower.profiles.followUser(followed.uid);
    await deleteAsAdmin(`users/${followed.uid}`);

    await follower.profiles.unfollowUser(followed.uid);
    expect((await follower.profiles.getProfile(follower.uid))?.followingCount).toBe(0);
    expect(await follower.profiles.getFollowing(follower.uid)).toEqual([]);
  });
});
