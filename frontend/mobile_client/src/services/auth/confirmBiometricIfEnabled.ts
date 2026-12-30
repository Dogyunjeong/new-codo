import { i18next } from '../../i18n';
import { BiometricAuthService } from './BiometricAuthService';
import { SignInError } from './SignInError';

export const confirmBiometricIfEnabled = async (): Promise<void> => {
  if (!(await BiometricAuthService.isBiometricEnabled())) {
    return;
  }

  // Someone who removed their face or fingerprint from the phone still has the password.
  if (!(await BiometricAuthService.isBiometricAvailable())) {
    return;
  }

  const { errorCode } = await BiometricAuthService.authenticate(
    i18next.t('auth.biometricPrompts.signIn'),
  );

  if (errorCode) {
    throw new SignInError(errorCode);
  }
};
