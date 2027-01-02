export const journeyForm = {
  create: {
    screenTitle: 'New Journey',
    submit: 'Create',
    submitting: 'Creating…',
    failed: 'Couldn’t create your journey',
    discardTitle: 'Discard this journey?',
  },
  edit: {
    screenTitle: 'Edit Journey',
    submit: 'Save',
    submitting: 'Saving…',
    failed: 'Couldn’t save your journey',
    discardTitle: 'Discard your changes?',
  },
  tryAgain: 'Try Again',
  discard: {
    message: 'What you’ve written here will be lost.',
    keepEditing: 'Keep Editing',
    confirm: 'Discard',
  },
  title: {
    label: 'Title',
    placeholder: 'Name your journey',
    errors: {
      missing: 'Give your journey a title.',
      tooLong: 'Use {{maxLength}} characters or fewer.',
    },
  },
  description: {
    label: 'Description',
    placeholder: 'What is this journey about?',
    tooLong: 'Use {{maxLength}} characters or fewer.',
  },
  category: {
    label: 'Category',
  },
  community: {
    label: 'Community',
    none: 'None',
    hint: 'Optional. The public steps of this journey also show up in the community you pick.',
  },
  visibility: {
    label: 'Who can see it',
    public: {
      name: 'Public',
      explanation: 'Anyone can see it',
    },
    private: {
      name: 'Private',
      explanation: 'Only you can see it',
    },
    optionLabel: '{{name}}, {{explanation}}',
  },
  coverTip:
    'The cover is always the newest photo from your steps, so there is nothing to upload here.',
  loadFailedTitle: 'Couldn’t load this journey',
  notAvailable: {
    title: 'This journey isn’t available',
    message: 'It may have been deleted, or it isn’t yours to edit.',
  },
} as const
