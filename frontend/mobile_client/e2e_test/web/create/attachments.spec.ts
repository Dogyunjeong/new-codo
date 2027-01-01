import { createTestIds } from '../../../src/components/create/createTestIds';
import { addLink, signInAndOpenNewStep } from './helpers/newStepModal';
import { expect, test } from './helpers/newStepTest';
import { choosePhotos, PHOTO_PATHS } from './helpers/photos';
import { createTestJourney } from './helpers/testJourneys';

test.beforeEach(async ({ page, person }) => {
  await createTestJourney(person, { title: 'Learning the cello' });
  await signInAndOpenNewStep(page, person);
});

test('only full web links can be added, and a link can be replaced and removed', async ({
  page,
}) => {
  const linkInput = page.getByTestId(createTestIds.linkInput);
  const confirmButton = page.getByTestId(createTestIds.linkConfirmButton);
  const linkRow = page.getByTestId(createTestIds.linkRow);
  await page.getByTestId(createTestIds.linkButton).click();
  await expect(confirmButton).toBeDisabled();

  await linkInput.fill('ftp://example.com');
  await linkInput.blur();
  await expect(confirmButton).toBeDisabled();
  // The same sentence is a hint at first, so the field itself has to say it is wrong.
  await expect(page.getByText('Enter a full link, like https://example.com')).toBeVisible();
  await expect(linkInput).toHaveAttribute('aria-invalid', 'true');
  await linkInput.fill('https://example.com/one');
  await expect(linkInput).not.toHaveAttribute('aria-invalid', 'true');
  await confirmButton.click();
  await expect(linkRow).toContainText('example.com');

  await page.getByTestId(createTestIds.linkButton).click();
  await expect(linkInput).toHaveValue('https://example.com/one');
  await linkInput.fill('https://example.org/two');
  await page.getByTestId(createTestIds.linkCancelButton).click();
  await expect(linkRow).toContainText('example.com');
  await addLink(page, 'https://example.org/two');
  await expect(linkRow).toContainText('example.org');

  await page.getByTestId(createTestIds.removeLinkButton).click();
  await expect(linkRow).toBeHidden();
});

test('a step takes four photos at most', async ({ page }) => {
  await choosePhotos(page, PHOTO_PATHS);
  await expect(page.getByTestId(createTestIds.photo(3))).toBeVisible();
  await expect(page.getByTestId(createTestIds.photo(4))).toHaveCount(0);
  await expect(page.getByTestId(createTestIds.galleryButton)).toBeDisabled();

  await page.getByTestId(createTestIds.removePhotoButton(3)).click();

  await expect(page.getByTestId(createTestIds.photo(3))).toHaveCount(0);
  await expect(page.getByTestId(createTestIds.galleryButton)).toBeEnabled();
});

test('a browser offers the gallery only', async ({ page }) => {
  await expect(page.getByTestId(createTestIds.galleryButton)).toBeVisible();
  await expect(page.getByTestId(createTestIds.cameraButton)).toHaveCount(0);
});
