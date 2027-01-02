import type { StepPage } from '@base/shared-types';
import { doc, getDoc } from 'firebase/firestore';
import { describe, expect, it } from 'vitest';
import { patchAsAdmin } from '../support/adminAccess.mts';
import type { EmulatorUser } from '../support/emulatorUser.mts';
import { setUpEmulatorUsers } from '../support/emulatorUsers.mts';
import { loadAllPages, type LoadFeedPage } from '../support/feedPages.mts';
import { createJourneyWithStep, stepRequest } from '../support/journeyWithStep.mts';
import { createPartnerStep, markAsPartnerStep } from '../support/partnerSteps.mts';

const createUsers = setUpEmulatorUsers();

/** Other tests fill the same feeds, so only the steps of these authors count. */
const loadStepIdsOf = async (
  authors: EmulatorUser[],
  loadPage: LoadFeedPage<StepPage['steps'][number]>,
): Promise<string[]> => {
  const authorIds = authors.map(({ uid }) => uid);
  const pages = await loadAllPages(loadPage);
  return pages
    .flatMap(({ steps }) => steps)
    .filter(({ author }) => authorIds.includes(author.userId))
    .map(({ id }) => id);
};

const loadGameSteps =
  ({ feed }: EmulatorUser) =>
  (cursor?: string) =>
    feed.getCommunitySteps('game', cursor);

const loadLanguageSteps =
  ({ feed }: EmulatorUser) =>
  (cursor?: string) =>
    feed.getCommunitySteps('language-learning', cursor);

const loadAppSteps =
  ({ feed }: EmulatorUser, learningLanguage?: string) =>
  (cursor?: string) =>
    feed.getPartnerAppSteps('woojoolearn', { learningLanguage }, cursor);

const feeds = [
  {
    name: 'a community',
    load: loadGameSteps,
    addToFeed: async () => {},
  },
  {
    name: 'a partner app',
    load: loadAppSteps,
    addToFeed: (stepId: string) => markAsPartnerStep(stepId),
  },
];

// Not concurrent: these read many pages, and too many at once break the emulator's stream.
describe.each(feeds)('the steps of $name', ({ load, addToFeed }) => {
  const createStepInFeed = async (
    author: EmulatorUser,
    options: Parameters<typeof createJourneyWithStep>[1] = {},
  ) => {
    const created = await createJourneyWithStep(author, { community: 'game', ...options });
    await addToFeed(created.step.id);
    return created;
  };

  it('come in pages without gaps or repeats, newest first', async () => {
    const [author, reader] = await createUsers('author', 'reader');
    const groups = await Promise.all(
      Array.from({ length: 4 }, () =>
        Array.from({ length: 6 }).reduce<Promise<{ id: string; createdAt: Date }[]>>(
          async (earlierSteps) => [...(await earlierSteps), (await createStepInFeed(author)).step],
          Promise.resolve([]),
        ),
      ),
    );
    const createdSteps = groups.flat();

    const pages = await loadAllPages(load(reader));
    const steps = pages
      .flatMap((page) => page.steps)
      .filter((step) => step.author.userId === author.uid);
    const times = steps.map(({ createdAt }) => createdAt.getTime());

    expect(pages.length).toBeGreaterThan(1);
    expect(pages.slice(0, -1).every((page) => page.steps.length === 20)).toBe(true);
    expect(steps).toHaveLength(24);
    expect(new Set(steps.map(({ id }) => id))).toEqual(new Set(createdSteps.map(({ id }) => id)));
    expect(times).toEqual([...times].sort((timeA, timeB) => timeB - timeA));
  });

  it('leave out private steps and journeys, also for their author', async () => {
    const [author, reader] = await createUsers('author', 'reader');
    const open = await createStepInFeed(author);
    const ofPrivateJourney = await createStepInFeed(author, { isPrivate: true });
    const privateStep = await author.posts.createStep(
      stepRequest(open.journeyId, { isPrivate: true }),
    );
    await addToFeed(privateStep.id);

    expect(await loadStepIdsOf([author], load(reader))).toEqual([open.step.id]);
    expect(await loadStepIdsOf([author], load(author))).toEqual([open.step.id]);

    await author.profiles.updateJourney(ofPrivateJourney.journeyId, { isPrivate: false });
    expect(await loadStepIdsOf([author], load(reader))).toEqual([
      ofPrivateJourney.step.id,
      open.step.id,
    ]);
    await author.profiles.updateJourney(open.journeyId, { isPrivate: true });
    expect(await loadStepIdsOf([author], load(reader))).toEqual([ofPrivateJourney.step.id]);
  });

  it('hide two people from each other after a block by one of them', async () => {
    const [blocker, blocked, witness] = await createUsers('blocker', 'blocked', 'witness');
    const { step: ofBlocker } = await createStepInFeed(blocker);
    const { step: ofBlocked } = await createStepInFeed(blocked);
    const loadBoth = (reader: EmulatorUser) => loadStepIdsOf([blocker, blocked], load(reader));
    expect(await loadBoth(blocker)).toEqual([ofBlocked.id, ofBlocker.id]);

    await blocker.safety.blockUser(blocked.uid);
    expect(await loadBoth(blocker)).toEqual([ofBlocker.id]);
    expect(await loadBoth(blocked)).toEqual([ofBlocked.id]);
    expect(await loadBoth(witness)).toEqual([ofBlocked.id, ofBlocker.id]);
  });
});

describe.concurrent('the steps of a partner app', () => {
  it('can be narrowed to one language', async () => {
    const [author, reader] = await createUsers('author', 'reader');
    const korean = await createPartnerStep(author, { learningLanguage: 'ko' });
    const french = await createPartnerStep(author, { learningLanguage: 'fr' });
    const ofNoLanguage = await createPartnerStep(author);
    await createJourneyWithStep(author);
    const loadIds = (learningLanguage?: string) =>
      loadStepIdsOf([author], loadAppSteps(reader, learningLanguage));

    expect(await loadIds()).toEqual([ofNoLanguage.id, french.id, korean.id]);
    expect(await loadIds('ko')).toEqual([korean.id]);
    expect(await loadIds('fr')).toEqual([french.id]);
    expect(await loadIds('de')).toEqual([]);
  });

  it('are in the community of their journey too', async () => {
    const [author, reader] = await createUsers('author', 'reader');
    const step = await createPartnerStep(author, { community: 'language-learning' });

    expect(await loadStepIdsOf([author], loadLanguageSteps(reader))).toEqual([step.id]);
  });
});

describe.concurrent('a journey in a community', () => {
  const loadPlaces = async (author: EmulatorUser, reader: EmulatorUser) => ({
    game: await loadStepIdsOf([author], loadGameSteps(reader)),
    language: await loadStepIdsOf([author], loadLanguageSteps(reader)),
  });

  const readStored = async (reader: EmulatorUser, path: string) =>
    (await getDoc(doc(reader.db, path))).data();

  it('takes its steps along to another community and out of it, and new ones too', async () => {
    const [author, reader] = await createUsers('author', 'reader');
    const { journeyId, step: first } = await createJourneyWithStep(author, { community: 'game' });
    expect(await loadPlaces(author, reader)).toEqual({ game: [first.id], language: [] });

    await author.profiles.updateJourney(journeyId, { community: 'language-learning' });
    const second = await author.posts.createStep(stepRequest(journeyId));
    expect(await loadPlaces(author, reader)).toEqual({
      game: [],
      language: [second.id, first.id],
    });

    await author.profiles.updateJourney(journeyId, { community: null });
    const third = await author.posts.createStep(stepRequest(journeyId));
    expect(await loadPlaces(author, reader)).toEqual({ game: [], language: [] });
    expect(await readStored(reader, `journeys/${journeyId}`)).toMatchObject({ community: null });
    await Promise.all(
      [first, second, third].map(async ({ id }) =>
        expect(await readStored(reader, `posts/${id}`)).toMatchObject({ journeyCommunity: null }),
      ),
    );
  });

  it('stays in it when only its title changes, and says so in its summary', async () => {
    const [author, reader] = await createUsers('author', 'reader');
    const { journeyId, step } = await createJourneyWithStep(author, { community: 'game' });
    const { journeyId: otherJourneyId } = await createJourneyWithStep(author);
    await author.profiles.updateJourney(journeyId, { title: 'Chess' });

    expect(await reader.profiles.getJourneySummary(journeyId)).toMatchObject({
      title: 'Chess',
      community: 'game',
    });
    expect(await reader.profiles.getJourneySummary(otherJourneyId)).toMatchObject({
      community: null,
    });
    expect(await loadPlaces(author, reader)).toEqual({ game: [step.id], language: [] });
  });

  it('gives its community to a step that moves into it', async () => {
    const [author, reader] = await createUsers('author', 'reader');
    const { step } = await createJourneyWithStep(author);
    const { journeyId, step: otherStep } = await createJourneyWithStep(author, {
      community: 'game',
    });
    await author.posts.createStep(stepRequest(journeyId, { stepId: step.id }));

    expect((await loadPlaces(author, reader)).game.sort()).toEqual([step.id, otherStep.id].sort());
  });

  it('can be an old one that joins with its old steps', async () => {
    const [author, reader] = await createUsers('author', 'reader');
    const { journeyId, step } = await createJourneyWithStep(author);
    await patchAsAdmin(`journeys/${journeyId}`, { community: null });
    await patchAsAdmin(`posts/${step.id}`, { journeyCommunity: null });
    expect(await readStored(reader, `posts/${step.id}`)).not.toHaveProperty('journeyCommunity');

    const newStep = await author.posts.createStep(stepRequest(journeyId));
    await author.profiles.updateJourney(journeyId, { community: 'game' });
    expect((await loadPlaces(author, reader)).game).toEqual([newStep.id, step.id]);
  });
});

describe('an old journey without a category', () => {
  it('can still be opened, and join a community', async () => {
    const [author] = await createUsers('author');
    const { journeyId, step } = await createJourneyWithStep(author, { isPrivate: true });
    await patchAsAdmin(`journeys/${journeyId}`, { category: null, community: null });
    await patchAsAdmin(`posts/${step.id}`, { journeyCommunity: null });

    await author.profiles.updateJourney(journeyId, { isPrivate: false });
    await author.profiles.updateJourney(journeyId, { community: 'game' });

    expect(await loadStepIdsOf([author], loadGameSteps(author))).toEqual([step.id]);
  });
});
