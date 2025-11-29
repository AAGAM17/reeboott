import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { useRouter } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { useMemo } from 'react';
import {
  Linking,
  SafeAreaView,
  ScrollView,
  StyleSheet,
  TouchableOpacity,
  View,
} from 'react-native';

import { ThemedText } from '@/components/themed-text';
import { useAppData } from '@/hooks/use-app-data';

const groundingPrompts = [
  {
    id: 'breath',
    title: 'Box breathing',
    body: '4 second inhale · 4 second hold · 4 second exhale · repeat 5 cycles.',
    icon: 'leaf',
  },
  {
    id: 'senses',
    title: '5 senses reset',
    body: 'Name 5 things you see, 4 you can touch, 3 you hear, 2 you smell, 1 you taste.',
    icon: 'color-palette',
  },
  {
    id: 'companion',
    title: 'Invite accountability',
    body: 'Text a trusted brother or spouse: “Pray for me right now, fight feels intense.”',
    icon: 'people-circle',
  },
];

const groundingSounds = [
  {
    id: 'worship',
    label: 'Play quick worship',
    url: 'https://open.spotify.com/playlist/37i9dQZF1DX0XUsuxWHRQd',
    icon: 'musical-notes',
  },
  {
    id: 'sermon',
    label: 'Watch short demo',
    url: 'https://www.youtube.com/watch?v=U3jvjBL08GU',
    icon: 'videocam',
  },
];

export default function TriggeredScreen() {
  const router = useRouter();
  const { dailyAffirmation } = useAppData();

  const shareablePrayer = useMemo(
    () => `I choose to refocus now. ${dailyAffirmation.prayer}`,
    [dailyAffirmation.prayer]
  );

  return (
    <LinearGradient colors={['#021528', '#0B2742', '#123E63']} style={styles.gradient}>
      <StatusBar style="light" />
      <SafeAreaView style={styles.safeArea}>
        <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
          <View style={styles.header}>
            <TouchableOpacity style={styles.backButton} onPress={() => router.back()}>
              <Ionicons name="chevron-back" size={20} color="#D7E8FF" />
              <ThemedText style={styles.backLabel}>Back</ThemedText>
            </TouchableOpacity>
            <ThemedText type="title" style={styles.title}>
              Breathe, you&apos;re not alone
            </ThemedText>
            <ThemedText style={styles.subtitle}>
              Take a breath. Steady your nervous system and choose one clear next action.
            </ThemedText>
          </View>

          <View style={styles.scriptureCard}>
            <Ionicons name="book" size={22} color="#FFE083" />
            <ThemedText style={styles.scripture}>
              “{dailyAffirmation.scripture}” — {dailyAffirmation.reference}
            </ThemedText>
            <ThemedText style={styles.prayer}>{shareablePrayer}</ThemedText>
          </View>

          <View style={styles.section}>
            <View style={styles.sectionHeader}>
              <Ionicons name="hand-left" size={20} color="#71E0A7" />
              <ThemedText type="subtitle" style={styles.sectionTitle}>
                Grounding steps
              </ThemedText>
            </View>
            <View style={styles.cardStack}>
              {groundingPrompts.map((prompt) => (
                <View key={prompt.id} style={styles.promptCard}>
                  <View style={styles.promptHeader}>
                    <Ionicons name={prompt.icon as any} size={20} color="#71E0A7" />
                    <ThemedText type="defaultSemiBold" style={styles.promptTitle}>
                      {prompt.title}
                    </ThemedText>
                  </View>
                  <ThemedText style={styles.promptBody}>{prompt.body}</ThemedText>
                </View>
              ))}
            </View>
          </View>

          <View style={styles.section}>
            <View style={styles.sectionHeader}>
              <Ionicons name="headset" size={20} color="#9FBFF5" />
              <ThemedText type="subtitle" style={styles.sectionTitle}>
                Quick support
              </ThemedText>
            </View>
            <View style={styles.linkRow}>
              {groundingSounds.map((item) => (
                <TouchableOpacity
                  key={item.id}
                  style={styles.linkButton}
                  onPress={() => void Linking.openURL(item.url)}
                >
                  <Ionicons name={item.icon as any} size={18} color="#05233F" />
                  <ThemedText type="defaultSemiBold" style={styles.linkLabel}>
                    {item.label}
                  </ThemedText>
                </TouchableOpacity>
              ))}
            </View>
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
  content: {
    padding: 24,
    gap: 28,
    paddingBottom: 120,
  },
  header: {
    gap: 16,
  },
  backButton: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    alignSelf: 'flex-start',
  },
  backLabel: {
    color: '#D7E8FF',
  },
  title: {
    color: '#EAF1FF',
    textAlign: 'left',
  },
  subtitle: {
    color: 'rgba(225,239,255,0.75)',
    lineHeight: 22,
  },
  scriptureCard: {
    backgroundColor: 'rgba(6,31,56,0.75)',
    borderRadius: 24,
    padding: 22,
    gap: 12,
  },
  scripture: {
    color: '#FFE083',
    lineHeight: 24,
  },
  prayer: {
    color: '#D7E8FF',
    lineHeight: 22,
  },
  section: {
    gap: 16,
  },
  sectionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  sectionTitle: {
    color: '#EAF1FF',
  },
  cardStack: {
    gap: 14,
  },
  promptCard: {
    backgroundColor: 'rgba(6,31,56,0.7)',
    borderRadius: 22,
    padding: 18,
    gap: 10,
  },
  promptHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  promptTitle: {
    color: '#71E0A7',
  },
  promptBody: {
    color: 'rgba(225,239,255,0.8)',
    lineHeight: 22,
  },
  linkRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 12,
  },
  linkButton: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: '#8FD8FF',
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderRadius: 18,
  },
  linkLabel: {
    color: '#05233F',
  },
});
