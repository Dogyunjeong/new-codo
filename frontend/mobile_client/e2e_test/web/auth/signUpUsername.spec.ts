import { expect, test } from '@playwright/test';
import { authTestIds } from '../../../src/components/auth/authTestIds';
import { submitSignUpForm } from './helpers/authForms';
import { findAccountsByEmail } from './helpers/emulatorAccounts';
import { findProfilesByDisplayName, readUsername } from './helpers/emulatorProfiles';
import { failUsernameSaves } from './helpers/failingUsernameSave';
import { registerTestPerson } from './helpers/registeredPerson';
import { hasWatchedElementAppeared, watchForElement } from './helpers/screenAppearances';
import { createTestPerson } from './helpers/testPerson';
import { expectHomeWithoutUsernameScreen, expectUsernameScreen } from './helpers/usernameScreen';

test('sign up saves the typed username and skips the username screen', async ({
  page,
  request,
}) => {
  const person = createTestPerson();

  await watchForElement(page, authTestIds.useUsernameButton);
  await page.goto('/auth/signup');
  await submitSignUpForm(page, person);
  await expectHomeWithoutUsernameScreen(page);

  expect(await hasWatchedElementAppeared(page)).toBe(false);
  const [profile] = await findProfilesByDisplayName(request, person.displayName);
  expect(readUsername(profile)).toBe(person.username);
});

test('a taken username is refused at the field and creates no account', async ({
  page,
  request,
}) => {
  const { username: takenUsername } = await registerTestPerson(request);
  const newPerson = { ...createTestPerson(), username: takenUsername };

  await page.goto('/auth/signup');
  await submitSignUpForm(page, newPerson);

  await expect(page.getByTestId(`${authTestIds.usernameInput}-error`)).toHaveText(
    'This username is taken. Try another.',
  );
  expect(await findAccountsByEmail(request, newPerson.email)).toEqual([]);
  expect(await findProfilesByDisplayName(request, newPerson.displayName)).toEqual([]);
});

test('when only saving the username fails, the username screen opens with the typed name', async ({
  page,
  request,
}) => {
  const person = createTestPerson();

  await failUsernameSaves(page);
  await page.goto('/auth/signup');
  await submitSignUpForm(page, person);

  await expectUsernameScreen(page);
  await expect(page.getByTestId(authTestIds.usernameInput)).toHaveValue(person.username);
  expect(await findAccountsByEmail(request, person.email)).toHaveLength(1);
});
