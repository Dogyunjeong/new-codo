import {
  communityTestIds,
  partnerAppTestIds,
} from '../../../src/components/communities/communityTestIds';
import { expect, test } from '../discover/helpers/discoverTest';
import { openDiscover } from '../discover/helpers/screens';
import { t } from '../discover/helpers/translate';
import { signIn } from '../support/signIn';
import { createWoojoolearnSteps } from './helpers/partnerSteps';

test('Discover leads to a community, its app, and the app’s steps in one language', async ({
  page,
  addTestPerson,
}) => {
  const learner = await addTestPerson('Language Learner');
  const [koreanStep, germanStep] = await createWoojoolearnSteps(learner, ['ko', 'de']);
  await signIn(page);
  await openDiscover(page);

  const communityCard = page.getByTestId(communityTestIds.communityCard('language-learning'));
  await expect(communityCard).toContainText(t('community.names.language-learning'));
  await communityCard.click();
  await expect(page).toHaveURL('/community/language-learning');
  await expect(page.getByTestId(communityTestIds.step(koreanStep.stepId))).toBeVisible();

  await page.getByTestId(communityTestIds.appRow('woojoolearn')).click();
  await expect(page).toHaveURL('/partner-app/woojoolearn');
  const koreanCard = page.getByTestId(partnerAppTestIds.step(koreanStep.stepId));
  const germanCard = page.getByTestId(partnerAppTestIds.step(germanStep.stepId));
  await expect(koreanCard).toBeVisible();
  await expect(germanCard).toBeVisible();

  const koreanPill = page.getByTestId(partnerAppTestIds.languagePill('ko'));
  await expect(koreanPill).toContainText(t('partnerApp.languages.ko'));
  await koreanPill.click();
  await expect(germanCard).toHaveCount(0);
  await expect(koreanCard).toContainText(koreanStep.content);
});

test('"from Woojoolearn" on a step opens the page of the app', async ({ page, addTestPerson }) => {
  const learner = await addTestPerson('Language Learner');
  const [step] = await createWoojoolearnSteps(learner, ['ko']);
  await signIn(page);
  await page.goto(`/step/${step.stepId}`);

  const sourceLink = page.getByTestId(partnerAppTestIds.stepSourceLink);
  await expect(sourceLink).toContainText(t('common.step.source.woojoolearn'));
  await sourceLink.click();

  await expect(page).toHaveURL('/partner-app/woojoolearn');
  await expect(page.getByTestId(partnerAppTestIds.step(step.stepId))).toBeVisible();
});

test('an unknown community shows that it does not exist', async ({ page }) => {
  await signIn(page);
  await page.goto('/community/knitting');

  await expect(page.getByTestId(communityTestIds.notFound)).toContainText(
    t('community.notFound.title'),
  );
});
