import AsyncStorage from '@react-native-async-storage/async-storage';
import * as SecureStore from 'expo-secure-store';

const STATE_KEY = 'reeboot::state';
const SECURE_STATE_KEY = 'reeboot::state::secure';

function buildKeys(scope?: string): { storageKey: string; secureKey: string } {
  if (!scope) {
    return { storageKey: STATE_KEY, secureKey: SECURE_STATE_KEY };
  }
  const suffix = `::${scope}`;
  return {
    storageKey: `${STATE_KEY}${suffix}`,
    secureKey: `${SECURE_STATE_KEY}${suffix}`,
  };
}

export type PersistedState<T> = T & {
  version: number;
};

export const STATE_VERSION = 3;

async function secureStoreAvailable(): Promise<boolean> {
  try {
    return (await SecureStore.isAvailableAsync()) ?? false;
  } catch (error) {
    console.warn('[storage] SecureStore availability check failed', error);
    return false;
  }
}

export async function loadState<T>(scope?: string): Promise<PersistedState<T> | null> {
  try {
    const { storageKey, secureKey } = buildKeys(scope);
    const secureEnabled = await secureStoreAvailable();
    if (secureEnabled) {
      const securePayload = await SecureStore.getItemAsync(secureKey);
      if (securePayload) {
        return JSON.parse(securePayload) as PersistedState<T>;
      }
    }

    const raw = await AsyncStorage.getItem(storageKey);
    if (!raw) {
      return null;
    }
    return JSON.parse(raw) as PersistedState<T>;
  } catch (error) {
    console.warn('[storage] Failed to load state', error);
    return null;
  }
}

export async function saveState<T>(
  state: PersistedState<T>,
  options: { useSecure: boolean; scope?: string }
): Promise<void> {
  const payload = JSON.stringify(state);
  try {
    const { storageKey, secureKey } = buildKeys(options.scope);
    if (options.useSecure && (await secureStoreAvailable())) {
      await SecureStore.setItemAsync(secureKey, payload);
      await AsyncStorage.removeItem(storageKey);
    } else {
      await AsyncStorage.setItem(storageKey, payload);
      if (await secureStoreAvailable()) {
        await SecureStore.deleteItemAsync(secureKey);
      }
    }
  } catch (error) {
    console.warn('[storage] Failed to save state', error);
  }
}

export async function clearState(scope?: string): Promise<void> {
  try {
    const { storageKey, secureKey } = buildKeys(scope);
    await AsyncStorage.removeItem(storageKey);
    if (await secureStoreAvailable()) {
      await SecureStore.deleteItemAsync(secureKey);
    }
  } catch (error) {
    console.warn('[storage] Failed to clear state', error);
  }
}
