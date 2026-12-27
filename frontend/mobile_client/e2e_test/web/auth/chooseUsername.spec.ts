import { expect, test } from '@playwright/test';
import { authTestIds } from '../../../src/components/auth/authTestIds';
import { testIds } from '../../../src/constants/testIds';
import { SEEDED_USER_CREDENTIALS } from '../helpers/signIn';
import { submitLogInForm } from './helpers/authForms';
import { findProfilesByDisplayName, readUsername } from './helpers/emulatorProfiles';
import { signInWithNewGoogleAccount } from './helpers/googlePopup';
import { cutFirestoreOff } from './helpers/firestoreConnection';
import { registerPerson, registerTestPerson } from './helpers/registeredPerson';
import { hasWatchedElementAppeared, watchForElement } from './helpers/screenAppearances';
import { createTestPerson, type TestPerson } from './helpers/testPerson';
import {
  expectHomeWithoutUsernameScreen,
  expectUsernameScreen,
  pressUseThisUsername,
  readSuggestedUsername,
  typeOwnUsername,
  waitForOtherSuggestion,
} from './helpers/usernameScreen';

const USERNAME_ERROR = `${authTestIds.usernameInput}-error`;

test.describe('after a first Google sign-in', () => {
  let person: TestPerson;

  test.beforeEach(async ({ page }) => {
    person = createTestPerson();
    await signInWithNewGoogleAccount(page, person);
    await expectUsernameScreen(page);
  });

  test('the suggested username can be kept and stays after a reload', async ({ page, request }) => {
    const suggestedUsername = await readSuggestedUsername(page);

    expect(suggestedUsername.length).toBeLessThanOrEqual(30);
    await pressUseThisUsername(page);
    await expectHomeWithoutUsernameScreen(page);

    await watchForElement(page, authTestIds.useUsernameButton);
    await page.reload();

    await expectHomeWithoutUsernameScreen(page);
    expect(await hasWatchedElementAppeared(page)).toBe(false);
    const [profile] = await findProfilesByDisplayName(request, person.displayName);
    expect(readUsername(profile)).toBe(suggestedUsername);
  });

  test('Shuffle makes another username, and that one is saved', async ({ page, request }) => {
    const firstUsername = await readSuggestedUsername(page);

    await page.getByTestId(authTestIds.shuffleUsernameButton).click();
    const secondUsername = await waitForOtherSuggestion(page, firstUsername);
    await pressUseThisUsername(page);
    await expectHomeWithoutUsernameScreen(page);

    const [profile] = await findProfilesByDisplayName(request, person.displayName);
    expect(readUsername(profile)).toBe(secondUsername);
  });

  test('a person can type a username of their own', async ({ page, request }) => {
    const suggestedUsername = await readSuggestedUsername(page);

    await page.getByTestId(authTestIds.typeOwnUsernameButton).click();
    await expect(page.getByTestId(authTestIds.usernameInput)).toHaveValue(suggestedUsername);
    await expect(page.getByTestId(authTestIds.usernameInput)).toBeFocused();
    await page.getByTestId(authTestIds.usernameInput).fill(person.username);
    await pressUseThisUsername(page);
    await expectHomeWithoutUsernameScreen(page);

    const [profile] = await findProfilesByDisplayName(request, person.displayName);
    expect(readUsername(profile)).toBe(person.username);
  });

  test('Back to Suggestions brings back the last suggestion', async ({ page }) => {
    const suggestedUsername = await readSuggestedUsername(page);

    await typeOwnUsername(page, person.username);
    await page.getByTestId(authTestIds.backToSuggestionsButton).click();

    expect(await readSuggestedUsername(page)).toBe(suggestedUsername);
    await expect(page.getByTestId(authTestIds.usernameInput)).toHaveCount(0);
  });

  test('a username that breaks the rules is refused at the field', async ({ page }) => {
    await readSuggestedUsername(page);
    await typeOwnUsername(page, 'a!');
    await pressUseThisUsername(page);

    await expect(page.getByTestId(USERNAME_ERROR)).toHaveText(
      'Use 3 to 30 letters, numbers or underscores.',
    );
    await expectUsernameScreen(page);
  });

  test('a taken username is refused at the field', async ({ page, request }) => {
    const { username: takenUsername } = await registerTestPerson(request);

    await readSuggestedUsername(page);
    await typeOwnUsername(page, takenUsername);
    await pressUseThisUsername(page);

    await expect(page.getByTestId(USERNAME_ERROR)).toHaveText(
      'This username is taken. Try another.',
    );
    await expectUsernameScreen(page);
  });

  test('a suggestion that was just taken is replaced', async ({ page, request }) => {
    // The first suggestion is held for this person; only a shuffled one can be lost.
    const firstUsername = await readSuggestedUsername(page);
    await page.getByTestId(authTestIds.shuffleUsernameButton).click();
    const suggestedUsername = await waitForOtherSuggestion(page, firstUsername);

    await registerPerson(request, { ...createTestPerson(), username: suggestedUsername });
    await pressUseThisUsername(page);

    await expect(page.getByTestId(testIds.auth.errorMessage)).toContainText(
      'Someone just took that one. Here is another.',
    );
    await waitForOtherSuggestion(page, suggestedUsername);
    await expectUsernameScreen(page);
  });

  test('neither a reload nor a link into the app gets past the choice', async ({ page }) => {
    await page.reload();
    await expectUsernameScreen(page);

    await page.goto('/');
    await expectUsernameScreen(page);

    await page.goto('/profile');
    await expectUsernameScreen(page);
  });

  test('a start without a connection does not get past the choice either', async ({
    page,
    request,
  }) => {
    const reconnect = await cutFirestoreOff(page);
    await page.reload();
    await expectUsernameScreen(page);
    await expect(page.getByTestId(authTestIds.usernameInput)).toBeVisible();

    await reconnect();
    await page.getByTestId(authTestIds.usernameInput).fill(person.username);
    await pressUseThisUsername(page);
    await expectHomeWithoutUsernameScreen(page);

    const [profile] = await findProfilesByDisplayName(request, person.displayName);
    expect(readUsername(profile)).toBe(person.username);
  });
});

test('the seeded user never sees the username screen', async ({ page }) => {
  await watchForElement(page, authTestIds.useUsernameButton);

  await page.goto('/auth/login');
  await submitLogInForm(page, SEEDED_USER_CREDENTIALS);

  await expectHomeWithoutUsernameScreen(page);
  expect(await hasWatchedElementAppeared(page)).toBe(false);
});
