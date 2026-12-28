import { testIds } from '../../constants/testIds'

/** The New Step modal's testIDs, for the components and their browser tests. */
export const createTestIds = {
  modal: 'new-step-modal',
  closeButton: testIds.post.cancelButton,
  shareButton: testIds.post.submitButton,
  shareError: 'new-step-share-error',
  shareErrorRetryButton: 'new-step-share-error-retry-button',
  shareErrorRemoveInspirationButton: 'new-step-share-error-remove-inspiration-button',

  lastStep: 'new-step-last-step',

  contentInput: testIds.post.textInput,
  contentCounter: 'new-step-content-counter',
  milestoneSwitch: 'new-step-milestone-switch',
  momentOption: (moment: 'up' | 'down') => `new-step-moment-${moment}`,
  downMomentAnswer: 'new-step-down-moment-answer',
  happenedAtButton: 'new-step-happened-at-button',

  journeySelector: 'new-step-journey-selector',
  createFirstJourneyButton: 'new-step-create-first-journey-button',
  journeySheet: 'new-step-journey-sheet',
  journeyOption: (journeyId: string) => `new-step-journey-option-${journeyId}`,
  newJourneyButton: 'new-step-new-journey-button',

  cameraButton: testIds.post.cameraButton,
  galleryButton: testIds.post.galleryButton,
  photo: (index: number) => `new-step-photo-${index}`,
  removePhotoButton: testIds.post.deleteMediaButton,
  photoNotice: 'new-step-photo-notice',

  linkButton: 'new-step-link-button',
  linkRow: 'new-step-link-row',
  removeLinkButton: 'new-step-remove-link-button',
  linkDialog: 'new-step-link-dialog',
  linkInput: 'new-step-link-input',
  linkConfirmButton: 'new-step-link-confirm-button',
  linkCancelButton: 'new-step-link-cancel-button',

  addInspirationButton: 'new-step-add-inspiration-button',
  inspirationQuote: 'new-step-inspiration-quote',
  removeInspirationButton: 'new-step-remove-inspiration-button',
  inspirationSheet: 'new-step-inspiration-sheet',
  inspirationSearchInput: 'new-step-inspiration-search-input',
  inspirationOption: (stepId: string) => `new-step-inspiration-option-${stepId}`,

  leaveDialog: 'new-step-leave-dialog',
  keepDraftButton: 'new-step-keep-draft-button',
  discardButton: 'new-step-discard-button',
  keepEditingButton: 'new-step-keep-editing-button',
} as const
