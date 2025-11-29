import { useState } from 'react';
import {
    Alert,
    KeyboardAvoidingView,
    Modal,
    Platform,
    Pressable,
    StyleSheet,
    TextInput,
    View,
} from 'react-native';

import { ThemedText } from '@/components/themed-text';

export type LogWinModalProps = {
  visible: boolean;
  onClose: () => void;
  onSubmit: (payload: { note?: string }) => Promise<void>;
};

export function LogWinModal({ visible, onClose, onSubmit }: LogWinModalProps) {
  const [note, setNote] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async () => {
    try {
      setSubmitting(true);
      await onSubmit({ note: note.trim() ? note.trim() : undefined });
      setNote('');
      onClose();
      Alert.alert('Logged', 'Nice work staying aligned with your streak.');
    } catch (error) {
      console.warn('[LogWinModal] Failed to submit win', error);
      Alert.alert('Something went wrong', 'Please try logging again.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Modal visible={visible} animationType="slide" transparent onRequestClose={onClose}>
      <KeyboardAvoidingView
        style={styles.overlay}
        behavior={Platform.select({ ios: 'padding', android: 'height' })}>
        <Pressable style={styles.backdrop} onPress={onClose} />
        <View style={styles.sheet}>
          <ThemedText type="subtitle" style={styles.title}>
            Log today&apos;s win
          </ThemedText>
          <ThemedText style={styles.subtitle}>
            Dropping a quick note helps the AI coach notice what is working for you.
          </ThemedText>
          <TextInput
            style={styles.textInput}
            value={note}
            onChangeText={setNote}
            placeholder="What helped you stay grounded?"
            placeholderTextColor="rgba(225,239,255,0.5)"
            multiline
          />
          <View style={styles.buttonRow}>
            <Pressable style={[styles.button, styles.cancel]} onPress={onClose} disabled={submitting}>
              <ThemedText type="defaultSemiBold" style={styles.cancelLabel}>
                Cancel
              </ThemedText>
            </Pressable>
            <Pressable
              style={[styles.button, styles.primary, submitting && styles.disabled]}
              onPress={handleSubmit}
              disabled={submitting}>
              <ThemedText type="defaultSemiBold" style={styles.primaryLabel}>
                Save win
              </ThemedText>
            </Pressable>
          </View>
        </View>
      </KeyboardAvoidingView>
    </Modal>
  );
}

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    justifyContent: 'flex-end',
  },
  backdrop: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
  },
  sheet: {
    backgroundColor: 'rgba(5, 35, 63, 0.95)',
    padding: 24,
    borderTopLeftRadius: 28,
    borderTopRightRadius: 28,
    gap: 16,
  },
  title: {
    color: '#E1EFFF',
  },
  subtitle: {
    color: 'rgba(225,239,255,0.7)',
  },
  textInput: {
    minHeight: 120,
    borderRadius: 18,
    padding: 16,
    backgroundColor: 'rgba(6, 31, 56, 0.75)',
    color: '#E1EFFF',
    borderColor: 'rgba(141,198,255,0.35)',
    borderWidth: 1,
    lineHeight: 22,
  },
  buttonRow: {
    flexDirection: 'row',
    gap: 12,
  },
  button: {
    flex: 1,
    paddingVertical: 14,
    borderRadius: 18,
    alignItems: 'center',
    justifyContent: 'center',
  },
  cancel: {
    backgroundColor: 'transparent',
    borderWidth: 1,
    borderColor: 'rgba(225,239,255,0.35)',
  },
  cancelLabel: {
    color: 'rgba(225,239,255,0.85)',
  },
  primary: {
    backgroundColor: '#8FD8FF',
  },
  primaryLabel: {
    color: '#031429',
  },
  disabled: {
    opacity: 0.6,
  },
});
