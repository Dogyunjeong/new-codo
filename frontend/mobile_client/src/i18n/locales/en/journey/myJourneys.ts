export const myJourneys = {
  screenTitle: 'My Journeys',
  newJourney: 'New Journey',
  lastStep: {
    today: 'Last step today',
    yesterday: 'Last step yesterday',
    daysAgo_one: 'Last step {{count}} day ago',
    daysAgo_other: 'Last step {{count}} days ago',
    onDate: 'Last step {{date}}',
  },
  noSteps: 'No steps yet',
  startingPoint: 'Where are you starting from?',
  addStepButton: 'Add Step',
  addStep: 'Add a step to {{title}}',
  addFirstStep: 'Add the first step to {{title}}',
  empty: {
    title: 'No journeys yet',
    message: 'Start with where you are today.',
    action: 'Start a Journey',
  },
  loadError: 'Couldn’t load your journeys',
} as const
