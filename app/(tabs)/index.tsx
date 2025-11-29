import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { useRouter } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { useEffect, useMemo, useRef, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  Animated,
  Easing,
  Pressable,
  SafeAreaView,
  ScrollView,
  StyleSheet,
  TouchableOpacity,
  View,
} from 'react-native';

import { LogWinModal } from '@/components/log-win-modal';
import { StreakEditorModal } from '@/components/streak-editor-modal';
import { ThemedText } from '@/components/themed-text';
import { useAppData } from '@/hooks/use-app-data';
import { generateAdaptivePrayer } from '@/services/ai-service';
import { speakIfEnabled } from '@/services/voice-coach';

function formatHoursLabel(hours: number | null): string {
  if (hours === null) {
    return 'Calibrating';
  }
  if (hours < 1) {
    return 'Under 1 hr';
  }
  return `${hours} hrs ago`;
}

function bandTint(band: 'Low' | 'Moderate' | 'High'): string {
  switch (band) {
    case 'High':
      return '#FF6B6B';
    case 'Moderate':
      return '#FFC857';
    default:
      return '#71E0A7';
  }
}

export default function HomeScreen() {
  const router = useRouter();
  const {
    ready,
    streakSummary,
    riskSnapshot,
    logWin,
    adjustStreak,
    resetStreak,
    logSurrender,
    surrenderedToday,
    dailyAffirmation,
    profile,
    settings,
  } = useAppData();
  const [logModalVisible, setLogModalVisible] = useState(false);
  const [streakEditorVisible, setStreakEditorVisible] = useState(false);
  const [prayerLoading, setPrayerLoading] = useState(false);
  const breathingPulse = useRef(new Animated.Value(1)).current;

  useEffect(() => {
    const loop = Animated.loop(
      Animated.sequence([
        Animated.timing(breathingPulse, {
          toValue: 1.15,
          duration: 4200,
          easing: Easing.inOut(Easing.ease),
          useNativeDriver: true,
        }),
        Animated.timing(breathingPulse, {
          toValue: 1,
          duration: 4200,
          easing: Easing.inOut(Easing.ease),
          useNativeDriver: true,
        }),
      ])
    );
    loop.start();
    return () => loop.stop();
  }, [breathingPulse]);

  const riskInsights = useMemo(
    () => [
      {
        label: 'Usual trigger hour',
        value: riskSnapshot.usualTriggerHour ?? 'Calibrating',
      },
      {
        label: 'Last logged urge',
        value: formatHoursLabel(riskSnapshot.hoursSinceLastUrge),
      },
      { label: 'Mood trend', value: riskSnapshot.moodTrend },
    ],
    [riskSnapshot]
  );

  const riskTint = bandTint(riskSnapshot.band);
  const greetingName = profile.displayName?.split(' ')[0] ?? 'friend';

  const handleLogWin = async ({ note }: { note?: string }) => {
    try {
      await logWin({ note });
    } catch (error) {
      console.warn('Failed to log win', error);
      throw error;
    }
  };

  const handleAdjustStreak = async ({ days, note }: { days: number; note?: string }) => {
    try {
      await adjustStreak({ days, note });
    } catch (error) {
      console.warn('Failed to adjust streak', error);
      throw error;
    }
  };

  const handleResetStreak = async ({ note }: { note?: string }) => {
    try {
      await resetStreak({ note });
    } catch (error) {
      console.warn('Failed to reset streak', error);
      throw error;
    }
  };

  const handleAdaptivePrayer = async () => {
    if (prayerLoading) {
      return;
    }
    setPrayerLoading(true);
    try {
      const prayer = await generateAdaptivePrayer({
        scripture: dailyAffirmation.scripture,
        reference: dailyAffirmation.reference,
        riskSnapshot,
        profile,
      });
      if (prayer) {
        Alert.alert('Guided prayer', prayer);
        speakIfEnabled(
          `Guided prayer inspired by ${dailyAffirmation.reference}. ${prayer}`,
          settings.voiceCoachEnabled,
          { preamble: 'Breathe. Here is your guided prayer.' }
        );
      } else {
        const fallback =
          'Adaptive prayers are offline. Confirm your OpenAI key is set and try again.';
        Alert.alert('Guided prayer', fallback);
        speakIfEnabled(fallback, settings.voiceCoachEnabled, {
          preamble: 'Heads up.',
        });
      }
    } catch (error) {
      console.warn('Adaptive prayer request failed', error);
      Alert.alert('Guided prayer', 'The AI coach is unavailable right now. Please try again later.');
      speakIfEnabled(
        'The AI coach is unavailable right now. Please try again later.',
        settings.voiceCoachEnabled,
        { preamble: 'Heads up.' }
      );
    } finally {
      setPrayerLoading(false);
    }
  };

  const goToJournal = () => router.push('/(tabs)/journal');
  const goToEmergency = () => router.push('/triggered');
  const goToSettings = () => router.push('/settings');

  if (!ready) {
    return (
      <LinearGradient colors={['#062649', '#0E3C68', '#1F6AB4']} style={styles.gradient}>
        <StatusBar style="light" />
        <SafeAreaView style={[styles.safeArea, styles.centered]}>
          <ThemedText type="subtitle" style={styles.loadingLabel}>
            Calibrating your dashboard...
          </ThemedText>
        </SafeAreaView>
      </LinearGradient>
    );
  }

  return (
    <LinearGradient colors={['#062649', '#0E3C68', '#1F6AB4']} style={styles.gradient}>
      <StatusBar style="light" />
      <SafeAreaView style={styles.safeArea}>
        <ScrollView
          contentContainerStyle={styles.content}
          showsVerticalScrollIndicator={false}
          bounces={false}>
          <View style={styles.topChipsRow}>
            <View style={[styles.chip, styles.riskChip]}>
              <Ionicons name="pulse" size={16} color={riskTint} />
              <ThemedText type="defaultSemiBold" style={styles.chipTextLight}>
                {`Risk: ${riskSnapshot.band}`}
              </ThemedText>
            </View>
            <TouchableOpacity style={[styles.chip, styles.settingsChip]} onPress={goToSettings}>
              <Ionicons name="settings" size={16} color="#D7E8FF" />
              <ThemedText type="defaultSemiBold" style={styles.chipTextLight}>
                Settings
              </ThemedText>
            </TouchableOpacity>
          </View>

          <View style={styles.heroBlock}>
            <ThemedText type="title" style={styles.heroGreeting}>{`Welcome back, ${greetingName}.`}</ThemedText>
            <ThemedText style={styles.heroMessage}>
              Build a focused day — one intentional session at a time.
            </ThemedText>
          </View>

          <Pressable style={styles.streakCard} onPress={() => setStreakEditorVisible(true)}>
            <ThemedText type="subtitle" style={styles.streakLabel}>
              Your streak
            </ThemedText>
            <ThemedText style={styles.streakNumber}>{`${streakSummary.current}`}</ThemedText>
            <ThemedText style={styles.streakSubtext}>{`Longest: ${streakSummary.longest} days`}</ThemedText>
            <View style={styles.streakActions}>
              <TouchableOpacity style={styles.streakActionButton} onPress={() => setLogModalVisible(true)}>
                <Ionicons name="add" size={18} color="#05233F" />
                <ThemedText type="defaultSemiBold" style={styles.streakActionLabel}>
                  Log win
                </ThemedText>
              </TouchableOpacity>
              <TouchableOpacity
                style={[styles.streakActionButton, styles.streakActionSecondary]}
                onPress={goToJournal}>
                <Ionicons name="journal" size={18} color="#D7E8FF" />
                <ThemedText type="defaultSemiBold" style={styles.streakActionSecondaryLabel}>
                  Mood check-in
                </ThemedText>
              </TouchableOpacity>
            </View>
          </Pressable>

          <View style={styles.surrenderCard}>
            <View style={styles.surrenderCopy}>
              <ThemedText type="subtitle" style={styles.surrenderTitle}>
                Daily intention
              </ThemedText>
              <ThemedText style={styles.surrenderSubtitle}>
                Set a short intention for today — a small, clear next step to protect your focus.
              </ThemedText>
            </View>
            <TouchableOpacity
              style={[styles.surrenderButton, surrenderedToday && styles.surrenderButtonDone]}
              onPress={() => void logSurrender()}
              disabled={surrenderedToday}
            >
              <Ionicons name={surrenderedToday ? 'checkmark-circle' : 'rocket'} size={20} color="#05233F" />
              <ThemedText type="defaultSemiBold" style={styles.surrenderButtonLabel}>
                {surrenderedToday ? 'Intention set' : "Set today's intention"}
              </ThemedText>
            </TouchableOpacity>
          </View>

          <TouchableOpacity style={styles.triggerButton} onPress={goToEmergency}>
            <Ionicons name="alert-circle" size={24} color="#05233F" />
            <View>
              <ThemedText type="defaultSemiBold" style={styles.triggerTitle}>
                I&apos;m feeling triggered
              </ThemedText>
              <ThemedText style={styles.triggerSubtitle}>
                Start grounding now
              </ThemedText>
            </View>
            <Ionicons name="chevron-forward" size={20} color="#05233F" />
          </TouchableOpacity>

          <View style={styles.section}>
            <View style={styles.sectionHeader}>
              <ThemedText type="subtitle" style={styles.sectionTitle}>
                Focus cue of the day
              </ThemedText>
              <Ionicons name="sparkles" size={18} color="#D7E8FF" />
            </View>
            <View style={styles.cardSurface}>
              <ThemedText style={styles.encouragement}>
                “{dailyAffirmation.scripture}”
              </ThemedText>
              <ThemedText style={styles.encouragementReference}>{dailyAffirmation.reference}</ThemedText>
              <ThemedText style={styles.encouragementPrayer}>{dailyAffirmation.prayer}</ThemedText>
              <TouchableOpacity
                style={[styles.cardButton, prayerLoading && styles.cardButtonDisabled]}
                onPress={handleAdaptivePrayer}
                disabled={prayerLoading}
              >
                {prayerLoading ? (
                  <ActivityIndicator size="small" color="#031429" />
                ) : (
                  <>
                    <Ionicons name="arrow-up-circle" size={18} color="#031429" />
                    <ThemedText type="defaultSemiBold" style={styles.cardButtonLabel}>
                      Save this focus cue
                    </ThemedText>
                  </>
                )}
              </TouchableOpacity>
            </View>
          </View>

          <View style={styles.section}>
            <View style={styles.sectionHeader}>
              <ThemedText type="subtitle" style={styles.sectionTitle}>
                Risk insights
              </ThemedText>
              <Ionicons name="analytics" size={18} color="#D7E8FF" />
            </View>
            <View style={styles.riskList}>
              {riskInsights.map((insight) => (
                <View key={insight.label} style={styles.riskRow}>
                  <ThemedText type="defaultSemiBold" style={styles.riskLabel}>
                    {insight.label}
                  </ThemedText>
                  <ThemedText style={styles.riskValue}>{insight.value}</ThemedText>
                </View>
              ))}
            </View>
          </View>

          <View style={styles.section}>
            <View style={styles.sectionHeader}>
              <ThemedText type="subtitle" style={styles.sectionTitle}>
                Breathing reset
              </ThemedText>
              <Ionicons name="infinite" size={18} color="#D7E8FF" />
            </View>
            <View style={styles.breathingContainer}>
              <Animated.View
                style={[styles.breathingCircle, { transform: [{ scale: breathingPulse }] }]}
              />
              <ThemedText style={styles.breathingPrompt}>Inhale | Hold | Exhale</ThemedText>
            </View>
          </View>
        </ScrollView>
      </SafeAreaView>
      <LogWinModal
        visible={logModalVisible}
        onClose={() => setLogModalVisible(false)}
        onSubmit={handleLogWin}
      />
      <StreakEditorModal
        visible={streakEditorVisible}
        initialDays={streakSummary.current}
        onClose={() => setStreakEditorVisible(false)}
        onSubmit={handleAdjustStreak}
        onReset={handleResetStreak}
      />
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
  centered: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  loadingLabel: {
    color: '#EAF1FF',
  },
  content: {
    padding: 24,
    gap: 28,
    paddingBottom: 80,
  },
  heroBlock: {
    gap: 8,
    paddingVertical: 4,
  },
  heroGreeting: {
    fontSize: 22,
  },
  heroMessage: {
    color: '#E0ECFF',
  },
  topChipsRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    gap: 12,
    flexWrap: 'wrap',
  },
  chip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 18,
    backgroundColor: 'rgba(255,255,255,0.08)',
  },
  neutralChip: {
    flex: 1,
  },
  riskChip: {
    flexShrink: 1,
  },
  settingsChip: {
    flexShrink: 1,
  },
  chipTextLight: {
    color: '#D7E8FF',
  },
  streakCard: {
    backgroundColor: 'rgba(5,35,63,0.7)',
    borderRadius: 28,
    padding: 24,
    shadowColor: '#02101F',
    shadowOpacity: 0.45,
    shadowRadius: 24,
    shadowOffset: { width: 0, height: 12 },
  },
  streakLabel: {
    color: '#9FBFF5',
    marginBottom: 12,
  },
  streakNumber: {
    fontSize: 72,
    fontWeight: '800',
    lineHeight: 80,
    color: '#EAF1FF',
    textAlign: 'center',
  },
  streakSubtext: {
    color: '#9FBFF5',
    textAlign: 'center',
    marginTop: 4,
  },
  streakActions: {
    flexDirection: 'row',
    gap: 12,
    marginTop: 24,
  },
  streakActionButton: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    paddingVertical: 14,
    borderRadius: 18,
    backgroundColor: '#8FD8FF',
  },
  streakActionLabel: {
    color: '#05233F',
  },
  streakActionSecondary: {
    backgroundColor: 'transparent',
    borderWidth: 1,
    borderColor: 'rgba(151,199,255,0.4)',
  },
  streakActionSecondaryLabel: {
    color: '#D7E8FF',
  },
  surrenderCard: {
    backgroundColor: 'rgba(5,35,63,0.68)',
    borderRadius: 24,
    padding: 22,
    gap: 18,
  },
  surrenderCopy: {
    gap: 8,
  },
  surrenderTitle: {
    color: '#EAF1FF',
  },
  surrenderSubtitle: {
    color: 'rgba(225,239,255,0.7)',
    lineHeight: 22,
  },
  surrenderButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 10,
    paddingVertical: 14,
    borderRadius: 18,
    backgroundColor: '#8FD8FF',
  },
  surrenderButtonDone: {
    backgroundColor: 'rgba(113,224,167,0.35)',
  },
  surrenderButtonLabel: {
    color: '#05233F',
  },
  triggerButton: {
    backgroundColor: '#FCDDEC',
    borderRadius: 24,
    padding: 20,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 16,
  },
  triggerTitle: {
    color: '#05233F',
    fontSize: 18,
  },
  triggerSubtitle: {
    color: '#0E3C68',
  },
  section: {
    gap: 16,
  },
  sectionHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  sectionTitle: {
    color: '#EAF1FF',
  },
  cardSurface: {
    backgroundColor: 'rgba(5,35,63,0.6)',
    borderRadius: 24,
    padding: 20,
    gap: 20,
  },
  encouragement: {
    color: '#D7E8FF',
    fontSize: 18,
    lineHeight: 26,
  },
  encouragementReference: {
    color: '#9FBFF5',
    marginTop: 8,
  },
  encouragementPrayer: {
    color: 'rgba(225,239,255,0.75)',
    marginTop: 12,
    lineHeight: 22,
  },
  cardButton: {
    alignSelf: 'flex-start',
    flexDirection: 'row',
    gap: 8,
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderRadius: 16,
    backgroundColor: '#8FD8FF',
  },
  cardButtonDisabled: {
    opacity: 0.6,
  },
  cardButtonLabel: {
    color: '#031429',
  },
  riskList: {
    backgroundColor: 'rgba(5,35,63,0.6)',
    borderRadius: 24,
    padding: 20,
    gap: 14,
  },
  riskRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  riskLabel: {
    color: '#9FBFF5',
  },
  riskValue: {
    color: '#EAF1FF',
    fontSize: 16,
    fontWeight: '600',
  },
  breathingContainer: {
    backgroundColor: 'rgba(5,35,63,0.6)',
    borderRadius: 24,
    paddingVertical: 32,
    alignItems: 'center',
    gap: 24,
  },
  breathingCircle: {
    width: 160,
    height: 160,
    borderRadius: 80,
    backgroundColor: 'rgba(143,216,255,0.25)',
    borderWidth: 2,
    borderColor: 'rgba(151,199,255,0.6)',
  },
  breathingPrompt: {
    color: '#D7E8FF',
    letterSpacing: 2,
    textTransform: 'uppercase',
  },
});
