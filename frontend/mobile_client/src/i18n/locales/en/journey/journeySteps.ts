export const journeySteps = {
  listLabel: 'Steps, oldest first',
  /** Stands in place of the steps in the middle of a long journey */
  fold: {
    show_one: 'Show {{count}} More Step',
    show_other: 'Show {{count}} More Steps',
    hide_one: 'Hide {{count}} Step',
    hide_other: 'Hide {{count}} Steps',
  },
  /** The owner's journey without steps */
  firstStep: {
    question: 'Where are you starting from?',
    message: 'Start small. A line or a photo will do.',
    addButton: 'Add My First Step',
  },
} as const
