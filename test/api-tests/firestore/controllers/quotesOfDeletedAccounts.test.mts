import { FieldValue } from 'firebase-admin/firestore';
import { describe, expect, it } from 'vitest';
import type { StepDetails, StepInspiration } from '@base/shared-types';
import { deleteAsAdmin, withAdminAccess } from '../support/adminAccess.mts';
import { setUpEmulatorUsers } from '../support/emulatorUsers.mts';
import { createJourneyWithStep, stepRequest } from '../support/journeyWithStep.mts';
import { CROWDED_STEP_PLACES, loadStepsByPlace } from '../support/stepsByPlace.mts';
import { findPathsWith } from '../support/storedTraces.mts';

const createUsers = setUpEmulatorUsers();

/** Long enough for its many reads, one after the other. */
const EVERYWHERE_TIMEOUT_MS = 150_000;

/** The quoted words by step id. Null for a step that shows no quote. */
type QuotesByStep = Record<string, string | null>;

const getQuotes = (
  steps: { id: string; inspiredBy?: StepInspiration | null }[],
  stepIds: string[],
): QuotesByStep =>
  Object.fromEntries(
    steps
      .filter(({ id }) => stepIds.includes(id))
      .map(({ id, inspiredBy }) => [id, inspiredBy?.excerpt ?? null]),
  );

/** Quotes had no author id before people could block each other. */
const removeAuthorId = (stepId: string): Promise<void> =>
  withAdminAccess(async ({ db }) => {
    await db.doc(`posts/${stepId}`).update({ 'inspiredBy.authorId': FieldValue.delete() });
  });

describe('quotes of someone who deleted their account', () => {
  it(
    'are hidden everywhere, also when the private journey around them becomes public',
    async () => {
      const names = ['leaver', 'other', 'friend', 'reader'];
      const [leaver, other, friend, reader] = await createUsers(...names);
      const { step: stepOfLeaver } = await createJourneyWithStep(leaver, { content: 'Leaver' });
      const { step: stepOfOther } = await createJourneyWithStep(other, { content: 'Other' });

      const hashtag = `tag${friend.uid}`.toLowerCase();
      const { journey } = await friend.profiles.createJourney({
        title: 'Private quotes',
        category: 'health',
        isPrivate: true,
      });
      const quote = ({ id }: StepDetails): Promise<StepDetails> =>
        friend.posts.createStep(
          stepRequest(journey.id, { hashtags: [hashtag], inspiredFromStepId: id }),
        );
      const quoteOfLeaver = await quote(stepOfLeaver);
      const quoteOfOther = await quote(stepOfOther);
      const oldQuoteOfLeaver = await quote(stepOfLeaver);
      await removeAuthorId(oldQuoteOfLeaver.id);

      const stepIds = [quoteOfLeaver.id, quoteOfOther.id, oldQuoteOfLeaver.id];
      const quotesBefore: QuotesByStep = {
        [quoteOfLeaver.id]: 'Leaver',
        [quoteOfOther.id]: 'Other',
        [oldQuoteOfLeaver.id]: 'Leaver',
      };
      const quotesAfterwards: QuotesByStep = {
        ...quotesBefore,
        [quoteOfLeaver.id]: null,
        [oldQuoteOfLeaver.id]: null,
      };
      expect(getQuotes(await friend.posts.getRelatedSteps(), stepIds)).toEqual(quotesBefore);

      await leaver.accountDeletion.deleteAccountData(leaver.uid);
      expect(await findPathsWith([leaver.uid])).toContain(`posts/${quoteOfLeaver.id}`);
      expect(getQuotes(await friend.posts.getRelatedSteps(), stepIds)).toEqual(quotesAfterwards);

      await friend.profiles.updateJourney(journey.id, { isPrivate: false });
      await reader.profiles.followUser(friend.uid);
      await Promise.all(stepIds.map((stepId) => reader.reactions.setStepSaved(stepId, true)));
      const stepsByPlace = await loadStepsByPlace(reader, {
        authorId: friend.uid,
        journeyId: journey.id,
        stepIds,
        hashtag,
      });

      Object.entries(stepsByPlace).forEach(([place, steps]) => {
        const quotes = getQuotes(steps, stepIds);

        if (CROWDED_STEP_PLACES.includes(place)) {
          expect(quotesAfterwards, place).toMatchObject(quotes);
          return;
        }

        expect(quotes, place).toEqual(quotesAfterwards);
      });

      // Home shows only the newest step of a journey.
      const { stories } = await reader.feed.getFollowingStories();
      expect(getQuotes(stories, stepIds)).toEqual({ [oldQuoteOfLeaver.id]: null });
    },
    EVERYWHERE_TIMEOUT_MS,
  );

  it('cannot be made any more', async () => {
    const [leaver, friend] = await createUsers('leaver', 'friend');
    const { step } = await createJourneyWithStep(leaver);
    const { journeyId } = await createJourneyWithStep(friend);
    await deleteAsAdmin(`users/${leaver.uid}`);

    await expect(
      friend.posts.createStep(stepRequest(journeyId, { inspiredFromStepId: step.id })),
    ).rejects.toMatchObject({ name: 'StepInspirationError', code: 'missing' });
  });
});

const storeQuoteBy = (stepId: string, authorId: unknown): Promise<void> =>
  withAdminAccess(async ({ db }) => {
    await db.doc(`posts/${stepId}`).update({
      inspiredBy: { stepId, authorId, authorUsername: 'nobody', excerpt: 'Forged' },
    });
  });

// Firestore refuses a whole lookup for one id like these. The rules let nobody name one as
// the author of a step that exists, but one may be stored from before they checked.
it.each(['a/b', '..', '__name__', 5, { id: 'nobody' }])(
  'a quote by the impossible author %j is hidden, and breaks no feed',
  async (authorId) => {
    const [forger, reader] = await createUsers('forger', 'reader');
    const { step, journeyId } = await createJourneyWithStep(forger);
    await storeQuoteBy(step.id, authorId);

    expect(await reader.posts.getJourneySteps(journeyId)).toMatchObject([
      { id: step.id, inspiredBy: null },
    ]);
    expect(await reader.posts.getStepsByUser(forger.uid)).toMatchObject([
      { id: step.id, inspiredBy: null },
    ]);
  },
);
