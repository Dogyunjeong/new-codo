import * as LocalAuthentication from 'expo-local-authentication';
import { Platform } from 'react-native';
import { getFeatureFlags } from '../../config/firebase.config';
import { i18next } from '../../i18n';
import { SecureStorage } from '../storage/SecureStorage';
import { SignInErrorCode } from './SignInError';

/** expo-secure-store allows only letters, digits, ".", "-" and "_" in a key. */
const BIOMETRIC_ENABLED_KEY = 'biometric_enabled';

export interface BiometricAuthResult {
  success: boolean;
  /** Set when `success` is false. */
  errorCode?: SignInErrorCode;
}

const toSignInErrorCode = (error: LocalAuthentication.LocalAuthenticationError): SignInErrorCode => {
  switch (error) {
    case 'user_cancel':
    case 'app_cancel':
    case 'system_cancel':
    case 'user_fallback':
      return 'cancelled';
    case 'lockout':
      return 'tooManyAttempts';
    default:
      return 'unknown';
  }
};

const isBiometricAvailable = async (): Promise<boolean> => {
  const [hasHardware, isEnrolled] = await Promise.all([
    LocalAuthentication.hasHardwareAsync(),
    LocalAuthentication.isEnrolledAsync(),
  ]);

  return hasHardware && isEnrolled;
};

const showBiometricPrompt = async (promptMessage: string): Promise<BiometricAuthResult> => {
  if (!(await isBiometricAvailable())) {
    return { success: false, errorCode: 'unknown' };
  }

  const result = await LocalAuthentication.authenticateAsync({
    promptMessage,
    requireConfirmation: Platform.OS === 'android',
  });

  if (!result.success) {
    return { success: false, errorCode: toSignInErrorCode(result.error) };
  }

  return { success: true };
};

/** Fingerprint and face checks on the phone. */
export class BiometricAuthService {
  static isBiometricAvailable(): Promise<boolean> {
    return isBiometricAvailable();
  }

  static async authenticate(promptMessage: string): Promise<BiometricAuthResult> {
    if (!(await BiometricAuthService.isBiometricEnabled())) {
      return { success: false, errorCode: 'unknown' };
    }

    return showBiometricPrompt(promptMessage);
  }

  static async enableBiometric(): Promise<BiometricAuthResult> {
    const result = await showBiometricPrompt(i18next.t('auth.biometricPrompts.enable'));

    if (result.success) {
      await SecureStorage.setItem(BIOMETRIC_ENABLED_KEY, 'true');
    }

    return result;
  }

  static async disableBiometric(): Promise<void> {
    await SecureStorage.removeItem(BIOMETRIC_ENABLED_KEY);
  }

  static async isBiometricEnabled(): Promise<boolean> {
    if (!getFeatureFlags().enableBiometricAuth) {
      return false;
    }

    return (await SecureStorage.getItem(BIOMETRIC_ENABLED_KEY)) === 'true';
  }
}
