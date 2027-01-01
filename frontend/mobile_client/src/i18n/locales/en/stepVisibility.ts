export const stepVisibility = {
  question: 'Who can see it?',
  onlyYouMark: 'Only you',
  onlyYouMarkLabel: 'Only you can see it',
  audience: {
    everyone: 'Everyone',
    onlyYou: 'Only you',
    buttonLabel: 'Who can see it? {{audience}}',
  },
  options: {
    everyone: {
      name: 'Everyone',
      explanation: 'Anyone can read it and relate to it.',
    },
    onlyYou: {
      name: 'Only You',
      explanation: 'The rest of this journey stays open to everyone.',
    },
    optionLabel: '{{name}}. {{explanation}}',
  },
} as const
