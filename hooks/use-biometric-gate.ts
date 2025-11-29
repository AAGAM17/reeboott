import { useCallback, useEffect, useState } from 'react';
import { AppState, Platform } from 'react-native';

import { requestBiometricUnlock } from '@/services/privacy-service';
import { useAppData } from './use-app-data';

export function useBiometricGate() {
  const { settings } = useAppData();
  const [locked, setLocked] = useState(false);

  const attemptUnlock = useCallback(async () => {
    if (!settings.biometricEnabled) {
      setLocked(false);
      return true;
    }
    const success = await requestBiometricUnlock();
    setLocked(!success);
    return success;
  }, [settings.biometricEnabled]);

  useEffect(() => {
    if (!settings.biometricEnabled) {
      setLocked(false);
      return;
    }
    attemptUnlock();
  }, [attemptUnlock, settings.biometricEnabled]);

  useEffect(() => {
    if (!settings.biometricEnabled || Platform.OS === 'web') {
      return;
    }
    const subscription = AppState.addEventListener('change', (status) => {
      if (status === 'active') {
        attemptUnlock();
      }
      if (status === 'background') {
        setLocked(true);
      }
    });
    return () => subscription.remove();
  }, [attemptUnlock, settings.biometricEnabled]);

  return {
    locked,
    unlock: attemptUnlock,
    requireLock: () => {
      if (settings.biometricEnabled) {
        setLocked(true);
      }
    },
  };
}
