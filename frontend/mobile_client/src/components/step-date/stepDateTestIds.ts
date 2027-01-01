/** The date sheet's testIDs, for the components and their browser tests. */
export const stepDateTestIds = {
  sheet: 'step-date-sheet',
  neighbourSteps: 'step-date-neighbour-steps',
  previousMonthButton: 'step-date-previous-month-button',
  nextMonthButton: 'step-date-next-month-button',
  day: (dayOfMonth: number) => `step-date-day-${dayOfMonth}`,
  doneButton: 'step-date-done-button',
} as const
