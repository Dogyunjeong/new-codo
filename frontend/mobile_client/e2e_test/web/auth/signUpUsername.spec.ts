import { expect, test } from '@playwright/test';
import { authTestIds } from '../../../src/components/auth/authTestIds';
import { findAccountsByEmail } from '../support/accounts';
import { createPersonDetails, createTestPerson } from '../support/testPeople';
import { hasWatchedElementAppeared, watchForElement } from '../support/watchedElement';
import { findProfilesByDisplayName } from './helpers/storedProfiles';
import { submitSignUpForm } from './helpers/authForms';
import { failUsernameSaves } from './helpers/failingUsernameSave';
import { expectHomeWithoutUsernameScreen, expectUsernameScreen } from './helpers/usernameScreen';

test('sign up saves the typed username and skips the username screen', async ({ page }) => {
  const person = createPersonDetails();

  await watchForElement(page, authTestIds.useUsernameButton);
  await page.goto('/auth/signup');
  await submitSignUpForm(page, person);
  await expectHomeWithoutUsernameScreen(page);

  expect(await hasWatchedElementAppeared(page)).toBe(false);
  const [profile] = await findProfilesByDisplayName(person.displayName);
  expect(profile.data.username).toBe(person.username);
});

test('a taken username is refused at the field and creates no account', async ({ page }) => {
  const { username: takenUsername } = await createTestPerson();
  const newPerson = { ...createPersonDetails(), username: takenUsername };

  await page.goto('/auth/signup');
  await submitSignUpForm(page, newPerson);

  await expect(page.getByTestId(`${authTestIds.usernameInput}-error`)).toHaveText(
    'This username is taken. Try another.',
  );
  expect(await findAccountsByEmail(newPerson.email)).toEqual([]);
  expect(await findProfilesByDisplayName(newPerson.displayName)).toEqual([]);
});

test('when only saving the username fails, the username screen opens with the typed name', async ({
  page,
}) => {
  const person = createPersonDetails();

  await failUsernameSaves(page);
  await page.goto('/auth/signup');
  await submitSignUpForm(page, person);

  await expectUsernameScreen(page);
  await expect(page.getByTestId(authTestIds.usernameInput)).toHaveValue(person.username);
  expect(await findAccountsByEmail(person.email)).toHaveLength(1);
});
