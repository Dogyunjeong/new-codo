import { isPermissionDenied } from './documentLookups.mts';
import { StepInspirationError } from './stepInspirationError.mts';

/**
 * Whether saving a step was clearly refused. After any other error, such as a
 * timeout, the save may still reach the server later.
 */
export const isStepSaveRefused = (error: unknown): boolean =>
  error instanceof StepInspirationError || isPermissionDenied(error);
