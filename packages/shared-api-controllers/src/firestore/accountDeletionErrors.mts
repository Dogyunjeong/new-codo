/**
 * The user began to delete this account and it is not finished. Some of their data
 * is already gone, so all they can still do is to delete the rest.
 */
export class AccountDeletionUnfinishedError extends Error {
  public readonly code = 'account-deletion-unfinished';

  constructor() {
    super('Deleting this account was started but not finished');
    this.name = 'AccountDeletionUnfinishedError';
  }
}

/**
 * The account to delete is not the one that is signed in. Another tab, for example,
 * can switch to another account while the deletion runs.
 */
export class AccountChangedError extends Error {
  public readonly code = 'account-changed';

  constructor() {
    super('The account to delete is not the one that is signed in');
    this.name = 'AccountChangedError';
  }
}
