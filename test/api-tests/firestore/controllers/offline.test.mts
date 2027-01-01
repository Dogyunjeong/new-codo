import {
  FirestoreAccountDeletionController,
  FirestoreCommentController,
  FirestoreFeedController,
  FirestoreMediaController,
  FirestorePostController,
  FirestoreProfileController,
  FirestoreReactionController,
  FirestoreSafetyController,
} from '@base/shared-api-controllers/firestore';
import { setLogLevel } from 'firebase/firestore';
import { afterAll, describe, it } from 'vitest';
import assert from 'node:assert/strict';
import { deleteMediaFolder } from '../../../../packages/shared-api-controllers/src/firestore/mediaFolder.mts';
import { stepRequest } from '../support/journeyWithStep.mts';
import { keepPhotoUnchanged } from '../support/keepPhotoUnchanged.mts';
import { createUnreachableFirebase } from '../support/unreachableFirebase.mts';

// Failed connections are expected here; without this the SDK logs each of them.
setLogLevel('silent');

const firebase = createUnreachableFirebase();
const accountDeletion = new FirestoreAccountDeletionController(firebase);
const comments = new FirestoreCommentController(firebase);
const feed = new FirestoreFeedController(firebase);
const media = new FirestoreMediaController(firebase, keepPhotoUnchanged);
const posts = new FirestorePostController(firebase);
const profiles = new FirestoreProfileController(firebase);
const reactions = new FirestoreReactionController(firebase);
const safety = new FirestoreSafetyController(firebase);

afterAll(() => firebase.dispose());

const profileChanges = { displayName: 'Mina', bio: '', interests: [] };
const newStep = stepRequest('journey');
const photo = 'data:image/png;base64,iVBORw0KGgo=';
const newJourney = { title: 'Learn to draw', description: '' };

const reads: [string, () => Promise<unknown>][] = [
  ['the for-you stories', () => feed.getForYouStories()],
  ['the following stories', () => feed.getFollowingStories()],
  ['the stories of a category', () => feed.getCategoryStories('health')],
  ['a category feed', () => feed.getCategoryFeed('health')],
  ['explore', () => feed.getExplore()],
  ['search', () => feed.search('mina')],
  ['comments', () => comments.getComments('step')],
  ['a step with its neighbors', () => posts.getStepWithNeighbors('step')],
  ['the steps of a journey', () => posts.getJourneySteps('journey')],
  ['the own steps around a new one', () => posts.getOwnStepsAround('journey')],
  ['the steps inspired by a step', () => posts.getStepsInspiredBy('step')],
  ['the steps of a user', () => posts.getStepsByUser('someone')],
  ['saved steps', () => posts.getSavedSteps()],
  ['related steps', () => posts.getRelatedSteps()],
  ['journeys', () => profiles.getJourneySummaries('someone')],
  ['the own journeys', () => profiles.getOwnJourneys()],
  ['followers', () => profiles.getFollowers('someone')],
  ['blocked people', () => safety.getBlockedUsers()],
];

const saves: [string, () => Promise<unknown>][] = [
  ['a step', () => posts.createStep(newStep)],
  ['who can see a step', () => posts.setStepPrivate('step', true)],
  ['the deletion of a step', () => posts.deleteStep('step')],
  ['a comment', () => comments.addComment('step', 'Hello')],
  ['a like', () => reactions.setStepLiked('step', true)],
  ['a saved step', () => reactions.setStepSaved('step', true)],
  ['a removed save', () => reactions.setStepSaved('step', false)],
  ['a profile', () => profiles.updateOwnProfile(profileChanges)],
  ['a journey', () => profiles.createJourney(newJourney)],
  ['who can see a journey', () => profiles.updateJourney('journey', { isPrivate: true })],
  ['the deletion of a journey', () => profiles.deleteJourney('journey')],
  ['a report', () => safety.reportStep('step', 'spam')],
  ['a block', () => safety.blockUser('someone')],
  ['an unblock', () => safety.unblockUser('someone')],
  ['the deletion of an account', () => accountDeletion.deleteAccountData(firebase.uid)],
  ['a removed deletion mark', () => accountDeletion.removeDeletionMark(firebase.uid)],
  ['a restored deletion mark', () => accountDeletion.restoreDeletionMark(firebase.uid)],
];

// A save that waits for the connection never settles, and fails by timeout.
describe.concurrent('without a connection', () => {
  it.each(reads)('loading %s fails instead of looking empty', async (_name, load) => {
    await assert.rejects(load(), { code: 'unavailable' });
  });

  it.each(saves)('saving %s fails instead of waiting forever', async (_name, save) => {
    await assert.rejects(save(), { code: 'unavailable' });
  });

  it('deleting all photos of a user fails like everything else', async () => {
    await assert.rejects(deleteMediaFolder(firebase, firebase.uid), { code: 'unavailable' });
  });

  it('uploading photos fails instead of trying for 10 minutes', async () => {
    await assert.rejects(media.uploadPhotos([photo, photo]), {
      code: 'storage/retry-limit-exceeded',
    });
  });
});
