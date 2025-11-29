import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { StatusBar } from 'expo-status-bar';
import { useMemo, useState } from 'react';
import {
    SafeAreaView,
    ScrollView,
    StyleSheet,
    TextInput,
    TouchableOpacity,
    View,
} from 'react-native';

import { ThemedText } from '@/components/themed-text';

type MoodOption = {
  key: string;
  label: string;
  tone: string;
  icon: keyof typeof Ionicons.glyphMap;
};

const MOOD_OPTIONS: MoodOption[] = [
  { key: 'anchored', label: 'Anchored', tone: '#72E0A8', icon: 'leaf' },
  { key: 'steady', label: 'Steady', tone: '#8FD8FF', icon: 'water' },
  { key: 'restless', label: 'Restless', tone: '#FBD38C', icon: 'flame' },
  { key: 'strained', label: 'Strained', tone: '#F29CB3', icon: 'cloudy' },
  { key: 'triggered', label: 'Triggered', tone: '#FF6B6B', icon: 'warning' },
];

const JOURNAL_PROMPTS: Record<string, string[]> = {
  anchored: [
    'What helped you stay grounded today?',
    'Who or what made you feel supported?',
  ],
  steady: [
    'What routines kept you steady?',
    'Note a small win you want to repeat.',
  ],
  restless: [
    'What is your body asking for right now?',
    'Name the thought you want to release.',
  ],
  strained: [
    'Where is the tension landing in your day?',
    'How can you choose a kinder next step?',
  ],
  triggered: [
    'Pause and name the trigger in detail.',
    'What is one action that eases this edge?',
  ],
};

export default function JournalScreen() {
  const [selectedMood, setSelectedMood] = useState<MoodOption | null>(MOOD_OPTIONS[1]);
  const [entry, setEntry] = useState('');

  const prompts = useMemo(() => {
    if (!selectedMood) {
      return [
        'What is present for you right now?',
        'Describe one thing you\'re proud of from today.',
      ];
    }
    return JOURNAL_PROMPTS[selectedMood.key];
  }, [selectedMood]);

  return (
    <LinearGradient colors={['#041E3A', '#0A345C', '#144F7F']} style={styles.gradient}>
      <StatusBar style="light" />
      <SafeAreaView style={styles.safeArea}>
        <ScrollView
          style={styles.scroll}
          bounces={false}
          showsVerticalScrollIndicator={false}
          contentContainerStyle={styles.content}>
          <View style={styles.headerRow}>
            <View>
              <ThemedText type="subtitle" style={styles.headerLabel}>
                Mood journal
              </ThemedText>
              <ThemedText style={styles.headerSub}>Capture how today felt in your body.</ThemedText>
            </View>
            {selectedMood ? (
              <View style={[styles.moodBadge, { backgroundColor: `${selectedMood.tone}1A` }]}>
                <Ionicons name={selectedMood.icon} size={20} color={selectedMood.tone} />
                <ThemedText
                  type="defaultSemiBold"
                  style={[styles.moodBadgeLabel, { color: selectedMood.tone }]}>
                  {selectedMood.label}
                </ThemedText>
              </View>
            ) : null}
          </View>

          <View style={styles.moodGrid}>
            {MOOD_OPTIONS.map((option) => {
              const isSelected = selectedMood?.key === option.key;
              return (
                <TouchableOpacity
                  key={option.key}
                  activeOpacity={0.9}
                  style={[
                    styles.moodCard,
                    {
                      backgroundColor: isSelected
                        ? `${option.tone}33`
                        : 'rgba(255,255,255,0.06)',
                      borderColor: isSelected ? option.tone : 'rgba(255,255,255,0.1)',
                    },
                  ]}
                  onPress={() => setSelectedMood(option)}>
                  <View style={[styles.moodIconShell, { backgroundColor: `${option.tone}1F` }]}>
                    <Ionicons name={option.icon} size={22} color={option.tone} />
                  </View>
                  <ThemedText style={styles.moodLabel}>{option.label}</ThemedText>
                </TouchableOpacity>
              );
            })}
          </View>

          <View style={styles.promptSection}>
            <View style={styles.sectionHeader}>
              <ThemedText type="subtitle" style={styles.sectionTitle}>
                Guided prompts
              </ThemedText>
              <Ionicons name="sparkles" size={18} color="#CDE7FF" />
            </View>
            <View style={styles.promptList}>
              {prompts.map((prompt) => (
                <View key={prompt} style={styles.promptRow}>
                  <Ionicons name="ellipse" size={6} color="#8FD8FF" />
                  <ThemedText style={styles.promptText}>{prompt}</ThemedText>
                </View>
              ))}
            </View>
          </View>

          <View style={styles.entrySection}>
            <View style={styles.sectionHeader}>
              <ThemedText type="subtitle" style={styles.sectionTitle}>
                Today&apos;s reflection
              </ThemedText>
              <Ionicons name="color-wand" size={18} color="#CDE7FF" />
            </View>
            <TextInput
              value={entry}
              onChangeText={setEntry}
              multiline
              scrollEnabled
              placeholder="Let the thoughts land here..."
              placeholderTextColor="rgba(225,239,255,0.5)"
              style={styles.textInput}
            />
            <TouchableOpacity
              activeOpacity={0.9}
              style={[styles.saveButton, { opacity: entry.trim().length === 0 ? 0.5 : 1 }]}>
              <Ionicons name="checkmark-circle" size={20} color="#03203C" />
              <ThemedText type="defaultSemiBold" style={styles.saveLabel}>
                Save entry
              </ThemedText>
            </TouchableOpacity>
          </View>

          <View style={styles.footerCallout}>
            <Ionicons name="notifications" size={18} color="#CDE7FF" />
            <ThemedText style={styles.footerCopy}>
              Smart nudges adapt as you log more moods. Keep reflecting to teach the risk engine.
            </ThemedText>
          </View>
        </ScrollView>
      </SafeAreaView>
    </LinearGradient>
  );
}

const styles = StyleSheet.create({
  gradient: {
    flex: 1,
  },
  safeArea: {
    flex: 1,
  },
  scroll: {
    flex: 1,
  },
  content: {
    padding: 24,
    gap: 28,
    paddingBottom: 120,
  },
  headerRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  headerLabel: {
    color: '#E1EFFF',
  },
  headerSub: {
    color: 'rgba(225,239,255,0.65)',
    marginTop: 4,
  },
  moodBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 18,
  },
  moodBadgeLabel: {
    fontSize: 14,
  },
  moodGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 12,
  },
  moodCard: {
    width: '48%',
    minHeight: 96,
    borderRadius: 22,
    padding: 16,
    borderWidth: 1,
    gap: 12,
  },
  moodIconShell: {
    width: 36,
    height: 36,
    borderRadius: 18,
    alignItems: 'center',
    justifyContent: 'center',
  },
  moodLabel: {
    color: '#E1EFFF',
    fontSize: 16,
  },
  promptSection: {
    gap: 16,
  },
  sectionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  sectionTitle: {
    color: '#E1EFFF',
  },
  promptList: {
    backgroundColor: 'rgba(6, 31, 56, 0.65)',
    borderRadius: 24,
    padding: 20,
    gap: 16,
  },
  promptRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  promptText: {
    color: 'rgba(225,239,255,0.85)',
    flex: 1,
    lineHeight: 22,
  },
  entrySection: {
    gap: 16,
  },
  textInput: {
    minHeight: 180,
    borderRadius: 22,
    padding: 18,
    fontSize: 16,
    lineHeight: 24,
    color: '#E1EFFF',
    backgroundColor: 'rgba(6, 31, 56, 0.75)',
    borderWidth: 1,
    borderColor: 'rgba(141,198,255,0.35)',
  },
  saveButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    paddingVertical: 14,
    borderRadius: 18,
    backgroundColor: '#8FD8FF',
  },
  saveLabel: {
    color: '#03203C',
  },
  footerCallout: {
    flexDirection: 'row',
    gap: 12,
    alignItems: 'center',
    backgroundColor: 'rgba(6, 31, 56, 0.65)',
    borderRadius: 20,
    padding: 16,
  },
  footerCopy: {
    color: 'rgba(225,239,255,0.75)',
    flex: 1,
    lineHeight: 22,
  },
});
