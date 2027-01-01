// Everything seeding makes has an id that starts with this, so a second run can
// tell its own documents from everybody else's in the shared emulator.
export const SEED_ID_PREFIX = 'demoseed-';

export const toSeedId = (key) => `${SEED_ID_PREFIX}${key}`;

export const isSeedId = (id) => id.startsWith(SEED_ID_PREFIX);
