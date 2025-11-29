import { useEffect, useState } from 'react';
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

export type StreakEditorModalProps = {
  visible: boolean;
  initialDays: number;
  onClose: () => void;
  onSubmit: (payload: { days: number; note?: string }) => Promise<void>;
  onReset: (payload: { note?: string }) => Promise<void>;
};

export function StreakEditorModal({
  visible,
  initialDays,
  onClose,
  onSubmit,
  onReset,
}: StreakEditorModalProps) {
  const [daysInput, setDaysInput] = useState(`${initialDays}`);
  const [note, setNote] = useState('');
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (!visible) {
      return;
    }
    setDaysInput(`${initialDays}`);
    setNote('');
  }, [visible, initialDays]);

  const trimmedNote = note.trim();

  const handleSave = async () => {
    const parsed = Number.parseInt(daysInput, 10);
    if (Number.isNaN(parsed) || parsed < 0) {
      Alert.alert('Invalid streak', 'Enter a non-negative number of days.');
      return;
    }

    try {
      setSubmitting(true);
      await onSubmit({ days: parsed, note: trimmedNote ? trimmedNote : undefined });
      setNote('');
      onClose();
      Alert.alert('Streak updated', "Your counter now reflects your current honesty date.");
    } catch (error) {
      console.warn('[StreakEditorModal] Failed to adjust streak', error);
      Alert.alert('Something went wrong', 'Please try adjusting again.');
    } finally {
      setSubmitting(false);
    }
  };

  const performReset = async () => {
    try {
      setSubmitting(true);
      await onReset({ note: trimmedNote ? trimmedNote : undefined });
      setNote('');
      onClose();
      Alert.alert('Streak reset', 'Thanks for choosing honesty. You are starting fresh today.');
    } catch (error) {
      console.warn('[StreakEditorModal] Failed to reset streak', error);
      Alert.alert('Could not reset', 'Please try again.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleResetPress = () => {
    Alert.alert(
      'Reset streak?',
      'This will set your streak back to zero and record a relapse note if provided.',
      [
        { text: 'Cancel', style: 'cancel' },
        { text: 'Reset', style: 'destructive', onPress: () => void performReset() },
      ]
    );
  };

  return (
    <Modal visible={visible} transparent animationType="slide" onRequestClose={onClose}>
      <KeyboardAvoidingView
        style={styles.overlay}
        behavior={Platform.select({ ios: 'padding', android: 'height' })}>
        <Pressable style={styles.backdrop} onPress={submitting ? undefined : onClose} />
        <View style={styles.sheet} pointerEvents={submitting ? 'none' : 'auto'}>
          <ThemedText type="subtitle" style={styles.title}>
            Adjust streak counter
          </ThemedText>
          <ThemedText style={styles.subtitle}>
            Honesty keeps momentum. Update your days or reset when needed.
          </ThemedText>

          <View style={styles.fieldGroup}>
            <ThemedText type="defaultSemiBold" style={styles.label}>
              Days without porn
            </ThemedText>
            <TextInput
              style={styles.numberInput}
              value={daysInput}
              onChangeText={setDaysInput}
              keyboardType="number-pad"
              placeholder="0"
              placeholderTextColor="rgba(225,239,255,0.4)"
            />
          </View>

          <View style={styles.fieldGroup}>
            <ThemedText type="defaultSemiBold" style={styles.label}>
              Optional honesty note
            </ThemedText>
            <TextInput
              style={styles.noteInput}
              value={note}
              onChangeText={setNote}
              placeholder="Add a reflection or context (kept private)."
              placeholderTextColor="rgba(225,239,255,0.4)"
              multiline
            />
          </View>

          <View style={styles.buttonRow}>
            <Pressable
              style={[styles.button, styles.resetButton]}
              onPress={handleResetPress}
              disabled={submitting}>
              <ThemedText type="defaultSemiBold" style={styles.resetLabel}>
                Reset streak
              </ThemedText>
            </Pressable>
            <Pressable
              style={[styles.button, styles.saveButton]}
              onPress={handleSave}
              disabled={submitting}>
              <ThemedText type="defaultSemiBold" style={styles.saveLabel}>
                Save changes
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
    gap: 18,
  },
  title: {
    color: '#E1EFFF',
  },
  subtitle: {
    color: 'rgba(225,239,255,0.7)',
  },
  fieldGroup: {
    gap: 10,
  },
  label: {
    color: '#9FBFF5',
  },
  numberInput: {
    borderRadius: 18,
    paddingHorizontal: 18,
    paddingVertical: 14,
    backgroundColor: 'rgba(6, 31, 56, 0.75)',
    color: '#E1EFFF',
    borderColor: 'rgba(141,198,255,0.35)',
    borderWidth: 1,
    fontSize: 24,
    fontWeight: '600',
  },
  noteInput: {
    minHeight: 96,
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
  resetButton: {
    backgroundColor: 'transparent',
    borderWidth: 1,
    borderColor: 'rgba(255,119,119,0.5)',
  },
  resetLabel: {
    color: '#FF9797',
  },
  saveButton: {
    backgroundColor: '#8FD8FF',
  },
  saveLabel: {
    color: '#031429',
  },
});
