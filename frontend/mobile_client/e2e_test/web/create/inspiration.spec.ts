import { createTestIds } from '../../../src/components/create/createTestIds';
import { testIds } from '../../../src/constants/testIds';
import { signIn } from '../helpers/signIn';
import {
  contentInput,
  openNewStepWithParams,
  shareStep,
  signInAndOpenNewStep,
} from './helpers/newStepModal';
import { expect, test } from './helpers/newStepTest';
import { readStepsOfUser } from './helpers/storedDocuments';
import {
  createTestJourney,
  createTestStep,
  saveStepForLater,
  type TestPerson,
} from './helpers/testPerson';

const createInspiringStep = async (
  author: TestPerson,
  step: { content: string; hashtags?: string[] },
) => {
  const journey = await createTestJourney(author, { title: 'Sketching', isPrivate: false });
  return createTestStep(author, journey, step);
};

test('Relate opens the modal with the step and journey filled in', async ({
  page,
  person,
  otherPerson,
}) => {
  await createTestJourney(person, { title: 'Learning the cello', lastStepMinutesAgo: 5 });
  const presetJourney = await createTestJourney(person, {
    title: 'Allotment',
    lastStepMinutesAgo: 90,
  });
  const inspiringStep = await createInspiringStep(otherPerson, { content: 'One pen, no eraser' });
  await signIn(page, person.credentials);

  await openNewStepWithParams(page, {
    journeyId: presetJourney.id,
    inspiredByStepId: inspiringStep.id,
  });

  const quote = page.getByTestId(createTestIds.inspirationQuote);
  await expect(quote).toContainText(`Inspired by ${otherPerson.displayName}`);
  await expect(quote).toContainText('One pen, no eraser');
  await expect(page.getByTestId(createTestIds.journeySelector)).toContainText(presetJourney.title);
  await contentInput(page).fill('No eraser for me either');
  await shareStep(page);
  expect(await readStepsOfUser(person.id)).toMatchObject([
    {
      journeyId: presetJourney.id,
      inspiredFromPostId: inspiringStep.id,
      inspiredBy: { stepId: inspiringStep.id, authorUsername: otherPerson.username },
    },
  ]);
});

test('a saved step can be chosen and removed again', async ({ page, person, otherPerson }) => {
  await createTestJourney(person, { title: 'Learning the cello' });
  const savedStep = await createInspiringStep(otherPerson, { content: 'One pen, no eraser' });
  await saveStepForLater(person, savedStep);
  await signInAndOpenNewStep(page, person);

  await page.getByTestId(createTestIds.addInspirationButton).click();
  await page.getByTestId(createTestIds.inspirationOption(savedStep.id)).click();
  await expect(page.getByTestId(createTestIds.inspirationSheet)).toBeHidden();
  await expect(page.getByTestId(createTestIds.inspirationQuote)).toContainText(savedStep.content);

  await page.getByTestId(createTestIds.removeInspirationButton).click();
  await expect(page.getByTestId(createTestIds.inspirationQuote)).toBeHidden();
  await expect(page.getByTestId(createTestIds.addInspirationButton)).toBeVisible();
});

test('search replaces the saved steps, and clearing it brings them back', async ({
  page,
  person,
  otherPerson,
}) => {
  await createTestJourney(person, { title: 'Learning the cello' });
  // The person's own id makes the hashtag unique in the shared emulators.
  const hashtag = person.username.replaceAll('_', '');
  const savedStep = await createInspiringStep(otherPerson, { content: 'One pen, no eraser' });
  const foundStep = await createInspiringStep(otherPerson, {
    content: 'Drew the queue at the bus stop',
    hashtags: [`#${hashtag}`],
  });
  await saveStepForLater(person, savedStep);
  await signInAndOpenNewStep(page, person);
  await page.getByTestId(createTestIds.addInspirationButton).click();
  const savedOption = page.getByTestId(createTestIds.inspirationOption(savedStep.id));
  const searchInput = page.getByTestId(createTestIds.inspirationSearchInput);
  await expect(savedOption).toBeVisible();

  await searchInput.fill(`${hashtag}nothing`);
  await expect(page.getByText('No steps found')).toBeVisible();
  await searchInput.fill('');
  await expect(savedOption).toBeVisible();
  await searchInput.fill(hashtag);
  await expect(savedOption).toBeHidden();
  await page.getByTestId(createTestIds.inspirationOption(foundStep.id)).click();

  await expect(page.getByTestId(createTestIds.inspirationQuote)).toContainText(foundStep.content);
});

test('without saved steps the picker says how to find one', async ({ page, person }) => {
  await createTestJourney(person, { title: 'Learning the cello' });
  await signInAndOpenNewStep(page, person);

  await page.getByTestId(createTestIds.addInspirationButton).click();

  await expect(page.getByText('No saved steps yet')).toBeVisible();
  await page.getByTestId(testIds.common.modalCloseButton).click();
  await expect(page.getByTestId(createTestIds.inspirationSheet)).toBeHidden();
});
