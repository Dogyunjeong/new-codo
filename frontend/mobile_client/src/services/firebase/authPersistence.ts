import { Platform } from 'react-native';
import { browserLocalPersistence, getReactNativePersistence, Persistence } from 'firebase/auth';
import AsyncStorage from '@react-native-async-storage/async-storage';

// Firebase ships `getReactNativePersistence` only in its React Native build and
// leaves it out of the public types, which describe the web build.
declare module 'firebase/auth' {
  export function getReactNativePersistence(storage: typeof AsyncStorage): Persistence;
}

const getNativeAuthPersistence = (): Persistence => getReactNativePersistence(AsyncStorage);

const getWebAuthPersistence = (): Persistence => browserLocalPersistence;

/**
 * Where Firebase keeps the signed-in session between app starts.
 *
 * The platforms differ because each Firebase build has only its own storage:
 * the React Native build needs AsyncStorage handed to it, and the web build has
 * no `getReactNativePersistence` (calling it crashes) but can use localStorage.
 */
export const getAuthPersistence = (): Persistence => {
  if (Platform.OS === 'web') {
    return getWebAuthPersistence();
  }

  return getNativeAuthPersistence();
};
