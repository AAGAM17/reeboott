import * as LocalAuthentication from 'expo-local-authentication';
import * as SecureStore from 'expo-secure-store';
import { Platform } from 'react-native';

const BIOMETRIC_FLAG_KEY = 'reeboot::privacy::biometric';
const ENCRYPTION_FLAG_KEY = 'reeboot::privacy::encryption';

export async function setBiometricEnabled(value: boolean): Promise<void> {
  try {
    if (await SecureStore.isAvailableAsync()) {
      await SecureStore.setItemAsync(BIOMETRIC_FLAG_KEY, value ? 'true' : 'false');
    }
  } catch (error) {
    console.warn('[privacy] Failed to persist biometric flag', error);
  }
}

export async function isBiometricEnabled(): Promise<boolean> {
  try {
    if (!(await SecureStore.isAvailableAsync())) {
      return false;
    }
    const value = await SecureStore.getItemAsync(BIOMETRIC_FLAG_KEY);
    return value === 'true';
  } catch (error) {
    console.warn('[privacy] Failed to read biometric flag', error);
    return false;
  }
}

export async function setEncryptionEnabled(value: boolean): Promise<void> {
  try {
    if (await SecureStore.isAvailableAsync()) {
      await SecureStore.setItemAsync(ENCRYPTION_FLAG_KEY, value ? 'true' : 'false');
    }
  } catch (error) {
    console.warn('[privacy] Failed to persist encryption flag', error);
  }
}

export async function isEncryptionEnabled(): Promise<boolean> {
  try {
    if (!(await SecureStore.isAvailableAsync())) {
      return false;
    }
    const value = await SecureStore.getItemAsync(ENCRYPTION_FLAG_KEY);
    return value === 'true';
  } catch (error) {
    console.warn('[privacy] Failed to read encryption flag', error);
    return false;
  }
}

export async function requestBiometricUnlock(promptMessage = 'Unlock Reboot'): Promise<boolean> {
  if (Platform.OS === 'web') {
    return true;
  }
  try {
    const hardware = await LocalAuthentication.hasHardwareAsync();
    if (!hardware) {
      return true;
    }
    const enrolled = await LocalAuthentication.isEnrolledAsync();
    if (!enrolled) {
      return true;
    }
    const result = await LocalAuthentication.authenticateAsync({ promptMessage });
    return result.success;
  } catch (error) {
    console.warn('[privacy] Biometric unlock failed', error);
    return false;
  }
}
