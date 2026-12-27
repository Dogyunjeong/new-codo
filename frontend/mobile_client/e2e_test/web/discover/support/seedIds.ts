// The ids that scripts/firestore/seed gives to the people, journeys and steps in
// its data files. Jamie signs in, follows Priya and Marcus, but not Sofia or Theo.
const toSeedId = (key: string): string => `demoseed-${key}`;

export const seededPeople = {
  jamie: toSeedId('jamie'),
  priya: toSeedId('priya'),
  marcus: toSeedId('marcus'),
  sofia: toSeedId('sofia'),
  theo: toSeedId('theo'),
};

export const seededJourneys = {
  jamiePottery: toSeedId('pottery'),
  sofiaRunning: toSeedId('running-after-surgery'),
  theoSketches: toSeedId('sketch-a-day'),
};

export const seededSteps = {
  jamieFirstMug: toSeedId('pottery-first-mug'),
  sofiaRiverPath: toSeedId('run-river-path'),
  theoHeavyWeek: toSeedId('sketch-heavy-week'),
};
