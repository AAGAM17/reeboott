import { ReactNode } from 'react';
import { ActivityIndicator, Pressable, StyleSheet, View } from 'react-native';

import { ThemedText } from '@/components/themed-text';
import { useBiometricGate } from '@/hooks/use-biometric-gate';

export function BiometricGate({ children }: { children: ReactNode }) {
  const { locked, unlock } = useBiometricGate();

  if (locked) {
    return (
      <View style={styles.overlay}>
        <View style={styles.card}>
          <ActivityIndicator color="#0F6FC4" style={styles.indicator} />
          <ThemedText type="title" style={styles.title}>
            Unlock with biometrics
          </ThemedText>
          <ThemedText style={styles.subtitle}>
            Your session is protected. Tap below to unlock and continue.
          </ThemedText>
          <Pressable style={styles.button} onPress={unlock}>
            <ThemedText type="defaultSemiBold" style={styles.buttonLabel}>
              Unlock
            </ThemedText>
          </Pressable>
        </View>
      </View>
    );
  }

  return <>{children}</>;
}

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    backgroundColor: 'rgba(4, 16, 32, 0.9)',
    alignItems: 'center',
    justifyContent: 'center',
    padding: 24,
  },
  card: {
    width: '100%',
    maxWidth: 360,
    borderRadius: 24,
    padding: 24,
    backgroundColor: 'rgba(5, 35, 63, 0.85)',
    alignItems: 'center',
    gap: 16,
  },
  indicator: {
    marginBottom: 4,
  },
  title: {
    color: '#E1EFFF',
    textAlign: 'center',
  },
  subtitle: {
    color: 'rgba(225,239,255,0.7)',
    textAlign: 'center',
  },
  button: {
    marginTop: 8,
    paddingVertical: 14,
    paddingHorizontal: 32,
    borderRadius: 18,
    backgroundColor: '#8FD8FF',
  },
  buttonLabel: {
    color: '#031429',
  },
});
