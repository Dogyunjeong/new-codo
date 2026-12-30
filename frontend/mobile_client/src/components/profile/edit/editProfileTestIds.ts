export const editProfileTestIds = {
  screen: 'edit-profile',
  /** ScreenHeader makes it from `screen`. */
  closeButton: 'edit-profile-close-button',
  saveButton: 'edit-profile-save-button',
  changePhotoButton: 'edit-profile-change-photo-button',
  photo: 'edit-profile-photo',
  photoSourceButton: (source: 'camera' | 'gallery') => `edit-profile-photo-${source}-button`,
  nameInput: 'edit-profile-name-input',
  usernameInput: 'edit-profile-username-input',
  bioInput: 'edit-profile-bio-input',
  tagInput: 'edit-profile-tag-input',
  addTagButton: 'edit-profile-add-tag-button',
  removeTagButton: (tag: string) => `edit-profile-remove-tag-${tag}`,
} as const
