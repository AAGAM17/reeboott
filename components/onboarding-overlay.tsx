import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { useMemo, useState } from 'react';
import {
  KeyboardAvoidingView,
  Modal,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';

import { ThemedText } from '@/components/themed-text';
import { useAppData } from '@/hooks/use-app-data';

const motivationOptions = [
  'Build consistent focus',
  'Protect my relationships',
  'Improve productivity',
  'Build healthier habits',
  'Stay accountable to community',
];

const triggerOptions = [
  'Late-night scrolling',
  'Stress or anxiety',
  'Loneliness',
  'Phone in bed',
  'Social media drift',
];

const supportOptions = [
  'Daily focus reminders',
  'Gentle risk nudges when urges spike',
  'Encouragement only — keep it quiet',
  'Accountability prompts for my circle',
];

const featureHighlights = [
  {
    icon: 'flame',
    title: 'Honest streaks',
    copy: 'Track wins and graceful resets without shame. Honesty is your superpower here.',
  },
  {
    icon: 'sparkles',
    title: 'Daily focus cues',
    copy: 'Wake up to a short focus cue each day that nudges you toward your priorities.',
  },
  {
    icon: 'shield',
    title: 'Emergency grounding',
    copy: 'Tap “I’m feeling triggered” for a breathing reset and accountability boost.',
  },
];

const TOTAL_STEPS = 7;

type ChipProps = {
  label: string;
  selected: boolean;
  onPress: () => void;
};

function OptionChip({ label, selected, onPress }: ChipProps) {
  return (
    <TouchableOpacity onPress={onPress} style={[styles.chip, selected && styles.chipSelected]}>
      <ThemedText type="defaultSemiBold" style={[styles.chipLabel, selected && styles.chipLabelSelected]}>
        {label}
      </ThemedText>
    </TouchableOpacity>
  );
}

export function OnboardingOverlay() {
  const { ready, settings, completeOnboarding } = useAppData();
  const [step, setStep] = useState(0);
  const [displayName, setDisplayName] = useState('');
  const [selectedMotivations, setSelectedMotivations] = useState<string[]>([]);
  const [motivationOther, setMotivationOther] = useState('');
  const [selectedTrigger, setSelectedTrigger] = useState<string | null>(null);
  const [triggerOther, setTriggerOther] = useState('');
  const [supportPreference, setSupportPreference] = useState<string | null>(null);
  const [accountabilityContact, setAccountabilityContact] = useState('');
  const [goalStatement, setGoalStatement] = useState('');
  const [healthDisclosures, setHealthDisclosures] = useState('');

  const skipOverlay = !ready || settings.hasCompletedOnboarding;

  const trimmedMotivationOther = motivationOther.trim();
  const compiledMotivations = useMemo(() => {
    const items = [...selectedMotivations];
    if (trimmedMotivationOther) {
      items.push(trimmedMotivationOther);
    }
    return Array.from(new Set(items.map((item) => item.trim()).filter(Boolean)));
  }, [selectedMotivations, trimmedMotivationOther]);

  const trimmedTriggerOther = triggerOther.trim();
  const triggerAnswer = trimmedTriggerOther || selectedTrigger || '';

  const trimmedContact = accountabilityContact.trim();
  const trimmedGoal = goalStatement.trim();
  const trimmedName = displayName.trim();
  const trimmedHealth = healthDisclosures.trim();

  const progress = ((step + 1) / TOTAL_STEPS) * 100;
  const ctaLabel = step === TOTAL_STEPS - 1 ? 'Begin my journey' : 'Continue';

  const canContinue = useMemo(() => {
    if (step === 2) {
      return compiledMotivations.length > 0;
    }
    if (step === 3) {
      return Boolean(triggerAnswer);
    }
    if (step === 4) {
      return Boolean(supportPreference);
    }
    return true;
  }, [step, compiledMotivations.length, triggerAnswer, supportPreference]);

  const goNext = () => {
    if (step === TOTAL_STEPS - 1) {
      void completeOnboarding({
        displayName: trimmedName || null,
        motivations: compiledMotivations,
        primaryTrigger: triggerAnswer || null,
        supportPreference,
        accountabilityContact: trimmedContact || null,
        goalStatement: trimmedGoal || null,
        healthDisclosures: trimmedHealth || null,
      });
      return;
    }
    setStep((prev) => Math.min(TOTAL_STEPS - 1, prev + 1));
  };

  const goBack = () => {
    setStep((prev) => Math.max(0, prev - 1));
  };

  const skipOnboarding = () => {
    void completeOnboarding();
  };

  const toggleMotivation = (value: string) => {
    setSelectedMotivations((prev) =>
      prev.includes(value) ? prev.filter((item) => item !== value) : [...prev, value]
    );
  };

  const renderStep = () => {
    switch (step) {
      case 0:
        return (
          <View style={styles.stepContent}>
            <ThemedText type="title" style={styles.stepTitle}>
              Welcome to Re:Boot
            </ThemedText>
            <ThemedText style={styles.stepCopy}>
              We walk this recovery road with Jesus, honesty, and daily surrender. Let’s personalize your journey.
            </ThemedText>
            <View style={styles.featureList}>
              {featureHighlights.map((item) => (
                <View key={item.title} style={styles.featureCard}>
                  <Ionicons name={item.icon as any} size={22} color="#8FD8FF" />
                  <View style={styles.featureTextGroup}>
                    <ThemedText type="defaultSemiBold" style={styles.featureTitle}>
                      {item.title}
                    </ThemedText>
                    <ThemedText style={styles.featureCopy}>{item.copy}</ThemedText>
                  </View>
                </View>
              ))}
            </View>
          </View>
        );
      case 1:
        return (
          <View style={styles.stepContent}>
            <ThemedText type="title" style={styles.stepTitle}>
              What should we call you?
            </ThemedText>
            <ThemedText style={styles.stepCopy}>
              Your name helps us personalize encouragement. First name or nickname works great.
            </ThemedText>
            <TextInput
              style={styles.textInput}
              value={displayName}
              onChangeText={setDisplayName}
              placeholder="e.g. David"
              placeholderTextColor="rgba(225,239,255,0.35)"
            />
          </View>
        );
      case 2:
        return (
          <View style={styles.stepContent}>
            <ThemedText type="title" style={styles.stepTitle}>
              What brings you here?
            </ThemedText>
            <ThemedText style={styles.stepCopy}>
              Choose every motivation that resonates. We’ll tailor the journey around these desires.
            </ThemedText>
            <View style={styles.chipGroup}>
              {motivationOptions.map((option) => (
                <OptionChip
                  key={option}
                  label={option}
                  selected={selectedMotivations.includes(option)}
                  onPress={() => toggleMotivation(option)}
                />
              ))}
            </View>
            <TextInput
              style={styles.textArea}
              value={motivationOther}
              onChangeText={setMotivationOther}
              placeholder="Anything else on your heart?"
              placeholderTextColor="rgba(225,239,255,0.35)"
              multiline
            />
          </View>
        );
      case 3:
        return (
          <View style={styles.stepContent}>
            <ThemedText type="title" style={styles.stepTitle}>
              What tends to trigger you?
            </ThemedText>
            <ThemedText style={styles.stepCopy}>
              Naming the pattern helps us surface grounded nudges exactly when you need them.
            </ThemedText>
            <View style={styles.chipGroup}>
              {triggerOptions.map((option) => (
                <OptionChip
                  key={option}
                  label={option}
                  selected={selectedTrigger === option}
                  onPress={() => setSelectedTrigger(option)}
                />
              ))}
            </View>
            <TextInput
              style={styles.textArea}
              value={triggerOther}
              onChangeText={setTriggerOther}
              placeholder="Describe another trigger that trips you up."
              placeholderTextColor="rgba(225,239,255,0.35)"
              multiline
            />
          </View>
        );
      case 4:
        return (
          <View style={styles.stepContent}>
            <ThemedText type="title" style={styles.stepTitle}>
              How can we support you first?
            </ThemedText>
            <ThemedText style={styles.stepCopy}>
              Pick the tone and rhythm that will serve you best right now. You can adjust any time in settings.
            </ThemedText>
            <View style={styles.cardColumn}>
              {supportOptions.map((option) => {
                const selected = supportPreference === option;
                return (
                  <TouchableOpacity
                    key={option}
                    onPress={() => setSupportPreference(option)}
                    style={[styles.supportCard, selected && styles.supportCardSelected]}
                  >
                    <Ionicons
                      name={selected ? 'checkmark-circle' : 'ellipse-outline'}
                      size={20}
                      color={selected ? '#71E0A7' : '#9FBFF5'}
                    />
                    <ThemedText
                      style={[styles.supportLabel, selected && styles.supportLabelSelected]}
                    >
                      {option}
                    </ThemedText>
                  </TouchableOpacity>
                );
              })}
            </View>
          </View>
        );
      case 5:
        return (
          <View style={styles.stepContent}>
            <ThemedText type="title" style={styles.stepTitle}>
              Any health considerations?
            </ThemedText>
            <ThemedText style={styles.stepCopy}>
              Share medical guidance, mental health disclosures, or anything a coach or clinician
              should honour. Optional but helps tailor support.
            </ThemedText>
            <TextInput
              style={styles.textArea}
              value={healthDisclosures}
              onChangeText={setHealthDisclosures}
              placeholder="e.g. Currently meeting with Dr. Singh, PTSD history, avoid hyperventilation exercises"
              placeholderTextColor="rgba(225,239,255,0.35)"
              multiline
            />
          </View>
        );
      case 6:
      default:
        return (
          <View style={styles.stepContent}>
            <ThemedText type="title" style={styles.stepTitle}>
              Almost ready
            </ThemedText>
            <ThemedText style={styles.stepCopy}>
              Drop an accountability contact (email or phone) and a focused goal for the next 30 days.
            </ThemedText>
            <TextInput
              style={styles.textInput}
              value={accountabilityContact}
              onChangeText={setAccountabilityContact}
              placeholder="Contact we can tee up if you ask for help"
              placeholderTextColor="rgba(225,239,255,0.35)"
              autoCapitalize="none"
            />
            <TextInput
              style={styles.textArea}
              value={goalStatement}
              onChangeText={setGoalStatement}
              placeholder="e.g. 7 honest check-ins + 1 accountability message each week"
              placeholderTextColor="rgba(225,239,255,0.35)"
              multiline
            />
            <View style={styles.summaryCard}>
              <ThemedText type="defaultSemiBold" style={styles.summaryTitle}>
                Your starting blueprint
              </ThemedText>
              <View style={styles.summaryList}>
                <View style={styles.summaryRow}>
                  <Ionicons name="person" size={16} color="#8FD8FF" />
                  <ThemedText style={styles.summaryCopy}>
                    {trimmedName || 'Staying anonymous for now'}
                  </ThemedText>
                </View>
                <View style={styles.summaryRow}>
                  <Ionicons name="heart" size={16} color="#8FD8FF" />
                  <ThemedText style={styles.summaryCopy}>
                    Motivations: {compiledMotivations.length ? compiledMotivations.join(', ') : '—'}
                  </ThemedText>
                </View>
                <View style={styles.summaryRow}>
                  <Ionicons name="flash" size={16} color="#8FD8FF" />
                  <ThemedText style={styles.summaryCopy}>
                    Trigger focus: {triggerAnswer || '—'}
                  </ThemedText>
                </View>
                <View style={styles.summaryRow}>
                  <Ionicons name="chatbubbles" size={16} color="#8FD8FF" />
                  <ThemedText style={styles.summaryCopy}>
                    Support tone: {supportPreference ?? '—'}
                  </ThemedText>
                </View>
                <View style={styles.summaryRow}>
                  <Ionicons name="people" size={16} color="#8FD8FF" />
                  <ThemedText style={styles.summaryCopy}>
                    Accountability: {trimmedContact || 'Add later in settings'}
                  </ThemedText>
                </View>
                <View style={styles.summaryRow}>
                  <Ionicons name="medkit" size={16} color="#8FD8FF" />
                  <ThemedText style={styles.summaryCopy}>
                    Health notes: {trimmedHealth || 'None shared yet'}
                  </ThemedText>
                </View>
              </View>
            </View>
          </View>
        );
    }
  };

  if (skipOverlay) {
    return null;
  }

  return (
    <Modal visible animationType="slide" transparent>
      <KeyboardAvoidingView
        style={styles.overlay}
        behavior={Platform.select({ ios: 'padding', android: undefined })}
      >
        <LinearGradient colors={['#021024', '#08233B', '#133E60']} style={styles.gradient}>
          <View style={styles.headerBar}>
            <Pressable onPress={skipOnboarding}>
              <ThemedText style={styles.skipText}>Skip</ThemedText>
            </Pressable>
            <View style={styles.progressTrack}>
              <View style={[styles.progressFill, { width: `${progress}%` }]} />
            </View>
          </View>
          <ScrollView
            contentContainerStyle={styles.scrollContent}
            keyboardShouldPersistTaps="handled"
            showsVerticalScrollIndicator={false}
          >
            {renderStep()}
          </ScrollView>

          <View style={styles.footerButtons}>
            <Pressable
              style={[styles.secondaryButton, step === 0 && styles.secondaryButtonDisabled]}
              onPress={goBack}
              disabled={step === 0}
            >
              <ThemedText style={styles.secondaryButtonLabel}>Back</ThemedText>
            </Pressable>
            <Pressable
              style={[styles.primaryButton, !canContinue && styles.primaryButtonDisabled]}
              onPress={goNext}
              disabled={!canContinue}
            >
              <ThemedText type="defaultSemiBold" style={styles.primaryButtonText}>
                {ctaLabel}
              </ThemedText>
            </Pressable>
          </View>
        </LinearGradient>
      </KeyboardAvoidingView>
    </Modal>
  );
}

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
  },
  gradient: {
    flex: 1,
    paddingHorizontal: 24,
    paddingTop: 56,
    paddingBottom: 32,
  },
  headerBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 24,
  },
  skipText: {
    color: 'rgba(225,239,255,0.7)',
  },
  progressTrack: {
    flex: 1,
    height: 6,
    borderRadius: 999,
    backgroundColor: 'rgba(225,239,255,0.2)',
    marginLeft: 16,
    overflow: 'hidden',
  },
  progressFill: {
    height: '100%',
    backgroundColor: '#8FD8FF',
  },
  scrollContent: {
    flexGrow: 1,
    paddingBottom: 40,
    gap: 24,
  },
  stepContent: {
    gap: 18,
  },
  stepTitle: {
    color: '#EAF1FF',
  },
  stepCopy: {
    color: 'rgba(225,239,255,0.75)',
    lineHeight: 22,
  },
  featureList: {
    gap: 14,
  },
  featureCard: {
    flexDirection: 'row',
    gap: 12,
    backgroundColor: 'rgba(6,31,56,0.7)',
    borderRadius: 20,
    padding: 16,
  },
  featureTextGroup: {
    flex: 1,
    gap: 4,
  },
  featureTitle: {
    color: '#EAF1FF',
  },
  featureCopy: {
    color: 'rgba(225,239,255,0.75)',
    lineHeight: 20,
  },
  textInput: {
    borderRadius: 18,
    paddingHorizontal: 18,
    paddingVertical: 14,
    backgroundColor: 'rgba(6,31,56,0.7)',
    color: '#EAF1FF',
    borderWidth: 1,
    borderColor: 'rgba(143,216,255,0.35)',
  },
  textArea: {
    borderRadius: 18,
    paddingHorizontal: 18,
    paddingVertical: 16,
    minHeight: 96,
    backgroundColor: 'rgba(6,31,56,0.7)',
    color: '#EAF1FF',
    borderWidth: 1,
    borderColor: 'rgba(143,216,255,0.35)',
    textAlignVertical: 'top',
  },
  chipGroup: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 10,
  },
  chip: {
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderRadius: 18,
    backgroundColor: 'rgba(143,216,255,0.25)',
  },
  chipSelected: {
    backgroundColor: '#8FD8FF',
  },
  chipLabel: {
    color: '#9FBFF5',
  },
  chipLabelSelected: {
    color: '#05233F',
  },
  cardColumn: {
    gap: 12,
  },
  supportCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    padding: 16,
    borderRadius: 18,
    backgroundColor: 'rgba(6,31,56,0.7)',
    borderWidth: 1,
    borderColor: 'rgba(143,216,255,0.25)',
  },
  supportCardSelected: {
    borderColor: '#71E0A7',
    backgroundColor: 'rgba(113,224,167,0.15)',
  },
  supportLabel: {
    flex: 1,
    color: 'rgba(225,239,255,0.78)',
    lineHeight: 20,
  },
  supportLabelSelected: {
    color: '#EAF1FF',
  },
  summaryCard: {
    gap: 12,
    borderRadius: 20,
    padding: 18,
    backgroundColor: 'rgba(6,31,56,0.75)',
    borderWidth: 1,
    borderColor: 'rgba(143,216,255,0.25)',
  },
  summaryTitle: {
    color: '#EAF1FF',
  },
  summaryList: {
    gap: 10,
  },
  summaryRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  summaryCopy: {
    color: 'rgba(225,239,255,0.75)',
    flex: 1,
  },
  footerButtons: {
    flexDirection: 'row',
    gap: 12,
  },
  secondaryButton: {
    flex: 1,
    paddingVertical: 14,
    borderRadius: 18,
    borderWidth: 1,
    borderColor: 'rgba(225,239,255,0.35)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  secondaryButtonDisabled: {
    opacity: 0.4,
  },
  secondaryButtonLabel: {
    color: 'rgba(225,239,255,0.85)',
  },
  primaryButton: {
    flex: 1,
    paddingVertical: 14,
    borderRadius: 18,
    backgroundColor: '#8FD8FF',
    alignItems: 'center',
    justifyContent: 'center',
  },
  primaryButtonDisabled: {
    opacity: 0.4,
  },
  primaryButtonText: {
    color: '#031429',
  },
});
