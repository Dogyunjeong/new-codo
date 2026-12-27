import { Platform, TurboModuleRegistry } from 'react-native';
import { getFeatureFlags, getOAuthConfig } from '../../config/firebase.config';

export interface AvailableSignInProviders {
  isGoogleAvailable: boolean;
  isAppleAvailable: boolean;
}

/** The browser opens Google's own popup, so it needs no native module and no client id. */
const canGoogleWorkOnWeb = (): boolean => true;

/** Expo Go and old builds do not contain the native module. */
const hasNativeGoogleModule = (): boolean => TurboModuleRegistry.get('RNGoogleSignin') !== null;

const canGoogleWorkOnAndroid = (): boolean =>
  hasNativeGoogleModule() && getOAuthConfig().googleWebClientId !== '';

const canGoogleWorkOnIos = (): boolean => {
  const { googleWebClientId, googleIosClientId } = getOAuthConfig();

  return hasNativeGoogleModule() && googleWebClientId !== '' && googleIosClientId !== '';
};

const canGoogleWorkOnThisPlatform = (): boolean => {
  switch (Platform.OS) {
    case 'web':
      return canGoogleWorkOnWeb();
    case 'android':
      return canGoogleWorkOnAndroid();
    case 'ios':
      return canGoogleWorkOnIos();
    default:
      return false;
  }
};

/**
 * The one place that decides which sign-in buttons are shown.
 *
 * A provider needs its feature flag to be on, and a platform it can work on:
 * - Google: on web always; on phones only with the native module and its client ids.
 * - Apple: only on iOS, because Apple's system dialog exists nowhere else.
 */
export const getAvailableSignInProviders = (): AvailableSignInProviders => {
  const { enableGoogleLogin, enableAppleLogin } = getFeatureFlags();

  return {
    isGoogleAvailable: enableGoogleLogin && canGoogleWorkOnThisPlatform(),
    isAppleAvailable: enableAppleLogin && Platform.OS === 'ios',
  };
};
