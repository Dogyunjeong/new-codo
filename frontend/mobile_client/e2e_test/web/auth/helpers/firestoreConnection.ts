import type { Page } from '@playwright/test';
import { FIRESTORE_EMULATOR_URL } from './emulatorAddresses';

/**
 * Cuts the app off from its data while the page itself still loads, as on a
 * phone without a connection. Returns the function that reconnects it.
 */
export const cutFirestoreOff = async (page: Page): Promise<() => Promise<void>> => {
  const firestoreRequests = `${FIRESTORE_EMULATOR_URL}/**`;

  await page.route(firestoreRequests, (route) => route.abort('internetdisconnected'));

  return () => page.unroute(firestoreRequests);
};
