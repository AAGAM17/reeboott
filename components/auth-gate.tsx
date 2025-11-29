import { LinearGradient } from 'expo-linear-gradient';
import { useState } from 'react';
import {
    ActivityIndicator,
    KeyboardAvoidingView,
    Modal,
    Platform,
    StyleSheet,
    TextInput,
    TouchableOpacity,
    View,
} from 'react-native';

import { ThemedText } from '@/components/themed-text';
import { useAppData } from '@/hooks/use-app-data';

export function AuthGate() {
  const { ready, authenticated, authBypassed, authenticate, skipAuthentication } = useAppData();
  const [identifier, setIdentifier] = useState('');
  const [status, setStatus] = useState<'idle' | 'loading' | 'sent' | 'error'>('idle');
  const [errorMessage, setErrorMessage] = useState('');

  const close = authenticated || authBypassed;

  const handleSendLink = async () => {
    const trimmed = identifier.trim();
    if (!trimmed) {
      setErrorMessage('Enter an email to receive a magic link.');
      setStatus('error');
      return;
    }

    setStatus('loading');
    setErrorMessage('');
    try {
      await authenticate({ identifier: trimmed });
      setStatus('sent');
    } catch (error) {
      console.warn('[auth] magic link request failed', error);
      setErrorMessage('Could not send link. Double-check the email and try again.');
      setStatus('error');
    }
  };

  if (!ready || close) {
    return null;
  }

  return (
    <Modal visible transparent animationType="fade">
      <KeyboardAvoidingView
        style={styles.fullscreen}
        behavior={Platform.select({ ios: 'padding', android: undefined })}
      >
        <LinearGradient colors={['#021024EE', '#08233BEE']} style={styles.gradient}>
          <View style={styles.card}>
            <ThemedText type="title" style={styles.title}>
              Sign in to Re:Boot
            </ThemedText>
            <ThemedText style={styles.subtitle}>
              We email you a secure magic link. No passwords, just your inbox.
            </ThemedText>
            <TextInput
              keyboardType="email-address"
              autoCapitalize="none"
              autoCorrect={false}
              placeholder="you@email.com"
              placeholderTextColor="rgba(225,239,255,0.35)"
              style={styles.input}
              value={identifier}
              onChangeText={(value) => {
                setIdentifier(value);
                if (status !== 'idle') {
                  setStatus('idle');
                  setErrorMessage('');
                }
              }}
            />
            <TouchableOpacity
              style={[styles.primaryButton, status === 'loading' && styles.disabledButton]}
              onPress={handleSendLink}
              disabled={status === 'loading'}
            >
              {status === 'loading' ? (
                <ActivityIndicator color="#05233F" />
              ) : (
                <ThemedText type="defaultSemiBold" style={styles.primaryLabel}>
                  Send magic link
                </ThemedText>
              )}
            </TouchableOpacity>

            {status === 'sent' ? (
              <ThemedText style={styles.successText}>
                Check your email. Tap the link from Re:Boot on this device to finish signing in.
              </ThemedText>
            ) : null}
            {status === 'error' && errorMessage ? (
              <ThemedText style={styles.errorText}>{errorMessage}</ThemedText>
            ) : null}

            <TouchableOpacity style={styles.secondaryButton} onPress={skipAuthentication}>
              <ThemedText type="defaultSemiBold" style={styles.secondaryLabel}>
                Continue as guest
              </ThemedText>
            </TouchableOpacity>
          </View>
        </LinearGradient>
      </KeyboardAvoidingView>
    </Modal>
  );
}

const styles = StyleSheet.create({
  fullscreen: {
    flex: 1,
  },
  gradient: {
    flex: 1,
    justifyContent: 'center',
    paddingHorizontal: 24,
  },
  card: {
    backgroundColor: 'rgba(6,31,56,0.95)',
    borderRadius: 24,
    padding: 24,
    gap: 18,
    shadowColor: '#010A16',
    shadowOpacity: 0.6,
    shadowRadius: 28,
    shadowOffset: { width: 0, height: 12 },
  },
  title: {
    color: '#EAF1FF',
  },
  subtitle: {
    color: 'rgba(225,239,255,0.75)',
    lineHeight: 22,
  },
  input: {
    borderRadius: 18,
    paddingHorizontal: 18,
    paddingVertical: 14,
    backgroundColor: 'rgba(2,16,36,0.85)',
    color: '#EAF1FF',
    borderWidth: 1,
    borderColor: 'rgba(143,216,255,0.35)',
  },
  primaryButton: {
    borderRadius: 18,
    paddingVertical: 14,
    alignItems: 'center',
    backgroundColor: '#8FD8FF',
  },
  primaryLabel: {
    color: '#05233F',
  },
  disabledButton: {
    opacity: 0.5,
  },
  successText: {
    color: '#71E0A7',
    lineHeight: 20,
  },
  errorText: {
    color: '#FF6B6B',
    lineHeight: 20,
  },
  secondaryButton: {
    borderRadius: 18,
    paddingVertical: 12,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: 'rgba(225,239,255,0.35)',
    marginTop: 6,
  },
  secondaryLabel: {
    color: 'rgba(225,239,255,0.85)',
  },
});
