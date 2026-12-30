import type { Page } from '@playwright/test';
import { FIRESTORE_EMULATOR_URL } from '../../support/emulatorAddresses';

const CHOSEN_USERNAME_PATTERN = /"isUsernameChosen":\{"booleanValue":true\}/;

/**
 * Cuts off only the write that marks a username as chosen. The profile itself is
 * still created, as when the connection drops between the two.
 */
export const failUsernameSaves = async (page: Page): Promise<void> => {
  await page.route(`${FIRESTORE_EMULATOR_URL}/**`, async (route) => {
    if (CHOSEN_USERNAME_PATTERN.test(route.request().postData() ?? '')) {
      await route.abort('connectionfailed');
      return;
    }

    await route.continue();
  });
};
